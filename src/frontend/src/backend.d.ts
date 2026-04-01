import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface TargetMonth {
    month: string;
    userId: string;
}
export interface SaleCategoryTarget {
    achieve: bigint;
    target: bigint;
    category: string;
}
export interface UserProfile {
    id: string;
    name: string;
    role: string;
}
export interface BackendEntryPayment {
    allCategories: Array<SaleCategoryTarget>;
    targetMonth: TargetMonth;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    allBackendEntryPaymentsForMonth(monthName: string): Promise<Array<BackendEntryPayment>>;
    allBackendEntryPaymentsForUserAllMonths(userId: string): Promise<Array<BackendEntryPayment>>;
    allBackendEntryPaymentsForUserForMonth(monthName: string, userId: string): Promise<Array<BackendEntryPayment>>;
    allMonths(): Promise<Array<string>>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createSalesperson(userPrincipal: Principal, profile: UserProfile): Promise<void>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    isValidMonth(monthName: string): Promise<boolean>;
    listAllUsers(): Promise<Array<UserProfile>>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    saveMonthName(monthName: string): Promise<boolean>;
    saveNewEntryForMonth(entry: BackendEntryPayment): Promise<boolean>;
    updateEntryForMonth(entry: BackendEntryPayment): Promise<boolean>;
    updateOwnAchievements(monthName: string, categoryUpdates: Array<SaleCategoryTarget>): Promise<boolean>;
}
