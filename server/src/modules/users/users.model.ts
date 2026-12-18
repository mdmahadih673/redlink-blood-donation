import { ObjectId } from "mongodb";
import db from "../../config/db.js";

export type UserRole = "donor" | "volunteer" | "admin";

export type UserStatus = "active" | "blocked";

export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export interface User {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  status: UserStatus;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  createdAt: Date;
  updatedAt: Date;
}

export const userSchema = db.collection<User>("users");

