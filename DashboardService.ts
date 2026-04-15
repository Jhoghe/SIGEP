import { 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  getCountFromServer 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

class DashboardService {
  async getStats() {
    try {
      const prisonersCount = await getCountFromServer(collection(db, 'prisoners'));
      const cellsCount = await getCountFromServer(collection(db, 'cells'));
      
      const occupiedCellsQuery = query(collection(db, 'cells'), where('status', '==', 'Lotada'));
      const occupiedCellsCount = await getCountFromServer(occupiedCellsQuery);
      
      const availableCellsQuery = query(collection(db, 'cells'), where('status', '==', 'Disponível'));
      const availableCellsCount = await getCountFromServer(availableCellsQuery);
      
      const isolatedQuery = query(collection(db, 'prisoners'), where('status', 'in', ['Isolamento', 'Solitária']));
      const isolatedCount = await getCountFromServer(isolatedQuery);
      
      const lawyerVisitsQuery = query(collection(db, 'visits'), where('type', '==', 'Jurídica'));
      const lawyerVisitsCount = await getCountFromServer(lawyerVisitsQuery);

      const recentTransfersQuery = query(collection(db, 'transfers'), orderBy('createdAt', 'desc'), limit(5));
      const recentTransfersSnapshot = await getDocs(recentTransfersQuery);
      const recentTransfers = recentTransfersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const recentLawyerVisitsQuery = query(
        collection(db, 'visits'), 
        where('type', '==', 'Jurídica'),
        orderBy('createdAt', 'desc'), 
        limit(5)
      );
      const recentLawyerVisitsSnapshot = await getDocs(recentLawyerVisitsQuery);
      const recentLawyerVisits = recentLawyerVisitsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const recentIncidentsQuery = query(collection(db, 'incidents'), orderBy('createdAt', 'desc'), limit(5));
      const recentIncidentsSnapshot = await getDocs(recentIncidentsQuery);
      const recentIncidents = recentIncidentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      return {
        prisoners: prisonersCount.data().count,
        cells: cellsCount.data().count,
        occupiedCells: occupiedCellsCount.data().count,
        availableCells: availableCellsCount.data().count,
        isolated: isolatedCount.data().count,
        visitors: 0, // Need more logic for total visitors if needed
        lawyerVisits: lawyerVisitsCount.data().count,
        recentTransfers,
        recentLawyerVisits,
        recentIncidents
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'dashboard/stats');
    }
  }
}

export const dashboardService = new DashboardService();
