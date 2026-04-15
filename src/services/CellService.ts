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
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

class CellService {
  private cellsCollection = 'cells';
  private pavilionsCollection = 'pavilions';

  async getPavilions() {
    try {
      const q = query(collection(db, this.pavilionsCollection), orderBy('name'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, this.pavilionsCollection);
    }
  }

  async createPavilion(data: any) {
    try {
      const docRef = await addDoc(collection(db, this.pavilionsCollection), {
        ...data,
        createdAt: serverTimestamp()
      });
      return { id: docRef.id };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, this.pavilionsCollection);
    }
  }

  async updatePavilion(id: string, data: any) {
    try {
      const docRef = doc(db, this.pavilionsCollection, id);
      await updateDoc(docRef, data);
      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${this.pavilionsCollection}/${id}`);
    }
  }

  async deletePavilion(id: string) {
    try {
      const docRef = doc(db, this.pavilionsCollection, id);
      await deleteDoc(docRef);
      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${this.pavilionsCollection}/${id}`);
    }
  }

  async getCells() {
    try {
      const q = query(collection(db, this.cellsCollection), orderBy('number'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, this.cellsCollection);
    }
  }

  async createCell(data: any) {
    try {
      const docRef = await addDoc(collection(db, this.cellsCollection), {
        ...data,
        createdAt: serverTimestamp()
      });
      return { id: docRef.id };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, this.cellsCollection);
    }
  }

  async updateCell(id: string, data: any) {
    try {
      const docRef = doc(db, this.cellsCollection, id);
      await updateDoc(docRef, data);
      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${this.cellsCollection}/${id}`);
    }
  }

  async deleteCell(id: string) {
    try {
      const docRef = doc(db, this.cellsCollection, id);
      await deleteDoc(docRef);
      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${this.cellsCollection}/${id}`);
    }
  }
}

export const cellService = new CellService();
