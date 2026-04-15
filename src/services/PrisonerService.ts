import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  startAfter,
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

class PrisonerService {
  private collectionName = 'prisoners';

  async getAll() {
    try {
      const q = query(collection(db, this.collectionName), orderBy('name'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, this.collectionName);
      return [];
    }
  }

  async getPrisoners(page: number = 1, pageSize: number = 10, search: string = '') {
    try {
      let q = query(
        collection(db, this.collectionName),
        orderBy('name'),
        limit(pageSize * page) // Simple pagination for now
      );

      if (search) {
        // Firestore doesn't support full-text search easily, 
        // using a simple prefix search or filtering client-side is often better for small datasets.
        // For now, we'll fetch all and filter if search is provided, or just use a basic query.
        q = query(
          collection(db, this.collectionName),
          where('name', '>=', search),
          where('name', '<=', search + '\uf8ff'),
          orderBy('name'),
          limit(pageSize * page)
        );
      }

      const querySnapshot = await getDocs(q);
      const prisoners = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      return {
        data: prisoners,
        total: querySnapshot.size,
        page,
        limit: pageSize,
        pages: Math.ceil(querySnapshot.size / pageSize)
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, this.collectionName);
    }
  }

  async createPrisoner(prisonerData: any) {
    try {
      // Get cell info if cell_id is provided
      let cellNumber = '';
      if (prisonerData.cell_id) {
        const cellDoc = await getDoc(doc(db, 'cells', prisonerData.cell_id));
        if (cellDoc.exists()) {
          cellNumber = cellDoc.data().number;
        }
      }

      const docRef = await addDoc(collection(db, this.collectionName), {
        ...prisonerData,
        cell_number: cellNumber,
        createdAt: serverTimestamp()
      });

      // Update cell occupancy
      if (prisonerData.cell_id) {
        await this.syncCellOccupancy(prisonerData.cell_id);
      }

      return { id: docRef.id };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, this.collectionName);
    }
  }

  async updatePrisoner(id: string, prisonerData: any) {
    try {
      const oldPrisoner = await this.getPrisonerById(id) as any;
      const oldCellId = oldPrisoner?.cell_id;
      
      // Get new cell info if cell_id changed
      let cellNumber = oldPrisoner?.cell_number;
      if (prisonerData.cell_id && prisonerData.cell_id !== oldCellId) {
        const cellDoc = await getDoc(doc(db, 'cells', prisonerData.cell_id));
        if (cellDoc.exists()) {
          cellNumber = cellDoc.data().number;
        }
      }

      const docRef = doc(db, this.collectionName, id);
      await updateDoc(docRef, {
        ...prisonerData,
        cell_number: cellNumber
      });

      // Sync cells
      if (prisonerData.cell_id) {
        await this.syncCellOccupancy(prisonerData.cell_id);
      }
      if (oldCellId && oldCellId !== prisonerData.cell_id) {
        await this.syncCellOccupancy(oldCellId);
      }

      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${this.collectionName}/${id}`);
    }
  }

  async deletePrisoner(id: string) {
    try {
      const prisoner = await this.getPrisonerById(id) as any;
      const cellId = prisoner?.cell_id;

      const docRef = doc(db, this.collectionName, id);
      await deleteDoc(docRef);

      if (cellId) {
        await this.syncCellOccupancy(cellId);
      }

      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${this.collectionName}/${id}`);
    }
  }

  private async syncCellOccupancy(cellId: string) {
    try {
      const q = query(collection(db, this.collectionName), where('cell_id', '==', cellId));
      const snapshot = await getDocs(q);
      const prisoners = snapshot.docs.map(doc => ({
        id: doc.id,
        name: doc.data().name,
        status: doc.data().status
      }));

      const currentOccupancy = prisoners.length;
      // Format: id:name:status|id:name:status
      const prisonersInfo = prisoners.map(p => `${p.id}:${p.name}:${p.status}`).join('|');

      const cellRef = doc(db, 'cells', cellId);
      const cellDoc = await getDoc(cellRef);
      
      if (cellDoc.exists()) {
        const capacity = cellDoc.data().capacity || 1;
        let status = cellDoc.data().status;
        
        if (status !== 'Interditada' && status !== 'Em manutenção') {
          status = currentOccupancy >= capacity ? 'Lotada' : 'Disponível';
        }

        await updateDoc(cellRef, {
          current_occupancy: currentOccupancy,
          prisoners_info: prisonersInfo,
          status: status
        });
      }
    } catch (error) {
      console.error('Error syncing cell occupancy:', error);
    }
  }

  async dischargePrisoner(id: string) {
    return this.updatePrisoner(id, { status: 'Liberado' });
  }

  async getPrisonerById(id: string) {
    try {
      const docRef = doc(db, this.collectionName, id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${this.collectionName}/${id}`);
    }
  }
}

export const prisonerService = new PrisonerService();
