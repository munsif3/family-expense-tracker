import { db } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { Trip } from '@/types';
import { addDoc, collection, deleteDoc, doc, Timestamp, updateDoc } from 'firebase/firestore';

export const tripService = {
    async createTrip(data: Omit<Trip, 'id' | 'createdAt' | 'createdBy'>, userId: string) {
        const tripData = {
            ...data,
            createdBy: userId,
            createdAt: Timestamp.now(),
            participantIds: Array.from(new Set([...data.participantIds, userId]))
        };
        return await addDoc(collection(db, COLLECTIONS.TRIPS), tripData);
    },

    async updateTrip(tripId: string, updates: Partial<Trip>) {
        await updateDoc(doc(db, COLLECTIONS.TRIPS, tripId), updates as any);
    },

    async deleteTrip(tripId: string) {
        await deleteDoc(doc(db, COLLECTIONS.TRIPS, tripId));
    },

    // Subcollection Helpers (Generic for brevity, could be explicit)
    async addSubItem<T>(tripId: string, subcollection: string, item: T) {
        return await addDoc(collection(db, COLLECTIONS.TRIPS, tripId, subcollection), item as any);
    },

    async updateSubItem<T>(tripId: string, subcollection: string, id: string, updates: Partial<T>) {
        await updateDoc(doc(db, COLLECTIONS.TRIPS, tripId, subcollection, id), updates as any);
    },

    async deleteSubItem(tripId: string, subcollection: string, id: string) {
        await deleteDoc(doc(db, COLLECTIONS.TRIPS, tripId, subcollection, id));
    },

    async batchAddTrips(trips: Partial<Trip>[], userId: string): Promise<number> {
        let count = 0;
        for (const data of trips) {
            try {
                // Ensure required fields
                if (!data.tripName) continue;

                await this.createTrip({
                    tripName: data.tripName,
                    startDate: data.startDate ? (data.startDate instanceof Timestamp ? data.startDate : Timestamp.fromDate(new Date(data.startDate))) : Timestamp.now(),
                    endDate: data.endDate ? (data.endDate instanceof Timestamp ? data.endDate : Timestamp.fromDate(new Date(data.endDate))) : Timestamp.now(),
                    participantIds: Array.isArray(data.participantIds) ? data.participantIds : [],
                    location: data.location || '',
                    tripType: data.tripType || 'local',
                    accommodations: Array.isArray(data.accommodations) ? data.accommodations : [],
                    usedCurrencies: Array.isArray(data.usedCurrencies) ? data.usedCurrencies : [],
                    budgets: Array.isArray(data.budgets) ? data.budgets : [],
                    budgetRates: data.budgetRates || {},
                } as any, userId);
                count++;
            } catch (e) {
                console.error("Failed to import trip", data, e);
            }
        }
        return count;
    }
};
