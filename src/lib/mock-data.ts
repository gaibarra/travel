import { TravelRequest, Expense, Notification } from './types';

// Removed embedded mock data. Keep exports as harmless stubs so imports don't break.

export const MOCK_TRAVEL_REQUESTS: TravelRequest[] = [];
export const MOCK_EXPENSES: Expense[] = [];
export const MOCK_NOTIFICATIONS: Notification[] = [];

export function getTravelRequestsByUser(_userId: string): TravelRequest[] { return []; }
export function getTravelRequestsByCompany(_companyId: string): TravelRequest[] { return []; }
export function getExpensesByUser(_userId: string): Expense[] { return []; }
export function getExpensesByCompany(_companyId: string): Expense[] { return []; }
export function getNotificationsByUser(_userId: string): Notification[] { return []; }
export function getExpensesByTravelRequest(_travelRequestId: string): Expense[] { return []; }