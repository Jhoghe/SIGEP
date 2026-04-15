import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  getDoc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface Incident {
  id?: string;
  title: string;
  description: string;
  type: 'capacity' | 'incident' | 'system' | 'security';
  severity: 'low' | 'medium' | 'high' | 'critical';
  date: string;
  time?: string;
  location?: string;
  involved_parties?: string[];
  status?: 'Aberto' | 'Em Andamento' | 'Resolvido' | 'Arquivado';
  inspector_id?: string;
  inspector_name?: string;
  created_at: any;
  is_read?: boolean;
}

class IncidentService {
  private collectionRef = collection(db, 'incidents');
  private path = 'incidents';

  async getAll() {
    try {
      const q = query(this.collectionRef, orderBy('created_at', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Incident));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, this.path);
      return [];
    }
  }

  async getById(id: string) {
    try {
      const docRef = doc(db, 'incidents', id);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        return { id: snapshot.id, ...snapshot.data() } as Incident;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${this.path}/${id}`);
      return null;
    }
  }

  async create(incident: Omit<Incident, 'id' | 'created_at'>) {
    try {
      return await addDoc(this.collectionRef, {
        ...incident,
        created_at: serverTimestamp(),
        is_read: false,
        status: incident.status || 'Aberto'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, this.path);
    }
  }

  async update(id: string, incident: Partial<Incident>) {
    try {
      const docRef = doc(db, 'incidents', id);
      return await updateDoc(docRef, {
        ...incident,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${this.path}/${id}`);
    }
  }

  async delete(id: string) {
    try {
      const docRef = doc(db, 'incidents', id);
      return await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${this.path}/${id}`);
    }
  }

  async markAsRead(id: string) {
    try {
      const docRef = doc(db, 'incidents', id);
      return await updateDoc(docRef, { is_read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${this.path}/${id}`);
    }
  }
}

export const incidentService = new IncidentService();
