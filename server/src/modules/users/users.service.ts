import { User, userSchema } from "./users.model.js";

export const loadUsers = async(): Promise<User[]> => {
  const users = await userSchema.find().toArray();
  return users;
}
