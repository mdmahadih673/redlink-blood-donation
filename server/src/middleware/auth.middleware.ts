import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";
import { ObjectId, type Filter } from "mongodb";
import { auth } from "../lib/auth.js";
import { userSchema, type User } from "../modules/users/users.model.js";

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

async function findUserById(userId: string): Promise<User | null> {
  const filters: Filter<User>[] = [{ id: userId }];

  if (ObjectId.isValid(userId)) {
    filters.unshift({ _id: new ObjectId(userId) } as Filter<User>);
  }

  const user = await userSchema.findOne({ $or: filters } as Filter<User>);
  if (!user) {
    return null;
  }

  return {
    ...user,
    id: user.id ?? user._id.toString(),
  };
}

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user?.id) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: Authentication required",
      });
      return;
    }

    const user = await findUserById(session.user.id);
    if (!user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: User not found",
      });
      return;
    }

    if (user.status === "blocked") {
      res.status(403).json({
        success: false,
        message: "Forbidden: Your account has been blocked",
      });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Authentication middleware error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authentication",
    });
  }
};

export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: Authentication required",
    });
    return;
  }

  if (req.user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Forbidden: Admin access required",
    });
    return;
  }

  next();
};
