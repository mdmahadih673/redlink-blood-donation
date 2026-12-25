import type { NextFunction, Request, Response } from "express";
import { ObjectId, type Filter } from "mongodb";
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
    const authOrigin =
      process.env.NEXT_AUTH_URL ||
      (process.env.CLIENT_ORIGIN || "http://localhost:3000").split(",")[0].trim();
    const response = req.headers.cookie
      ? await fetch(new URL("/api/auth/get-session", authOrigin), {
          headers: { cookie: req.headers.cookie },
          cache: "no-store",
          redirect: "error",
        })
      : null;
    if (response && !response.ok) {
      throw new Error(`Session service returned ${response.status}`);
    }
    const session = response
      ? ((await response.json()) as { user?: { id?: string } } | null)
      : null;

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

    if (process.env.NODE_ENV !== "development" && /^(admin|volunteer|donor)\.demo@redlink\.test$/i.test(user.email)) {
      res.status(403).json({ success: false, message: "Demo accounts are unavailable" });
      return;
    }

    if (user.status === "blocked") {
      res.status(403).json({
        success: false,
        message: "Forbidden: Your account has been blocked",
      });
      return;
    }

    for (const cookie of response?.headers.getSetCookie() ?? []) {
      res.append("Set-Cookie", cookie);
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
