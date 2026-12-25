import type { NextFunction, Request, Response } from "express";
import { ObjectId, type Filter } from "mongodb";
import {
  createRemoteJWKSet,
  errors,
  jwtVerify,
  type JWTPayload,
  type JWTVerifyGetKey,
} from "jose";
import { userSchema, type User } from "../modules/users/users.model.js";
import { getBetterAuthBaseUrl } from "../config/env.js";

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

const authBaseURL = getBetterAuthBaseUrl();

export type AccessTokenVerifier = (token: string) => Promise<JWTPayload>;

export function createAccessTokenVerifier(
  jwks: JWTVerifyGetKey,
  issuer: string,
): AccessTokenVerifier {
  return async (token) => {
    const { payload } = await jwtVerify(token, jwks, {
      algorithms: ["EdDSA"],
      issuer,
      audience: issuer,
    });
    return payload;
  };
}

const jwks = createRemoteJWKSet(new URL("/api/auth/jwks", authBaseURL));
const verifyAccessToken = createAccessTokenVerifier(jwks, authBaseURL);

export function createRequireAuth(
  verifyToken: AccessTokenVerifier = verifyAccessToken,
  lookupUser: (userId: string) => Promise<User | null> = findUserById,
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const authorization = req.header("authorization");
    const match = authorization?.match(/^Bearer ([^\s]+)$/i);
    if (!match) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: Bearer token required",
      });
      return;
    }

    try {
      const payload = await verifyToken(match[1]);
      if (!payload.sub) {
        res.status(401).json({
          success: false,
          message: "Unauthorized: Invalid access token",
        });
        return;
      }

      const user = await lookupUser(payload.sub);
      if (!user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized: User not found",
        });
        return;
      }

      if (
        process.env.NODE_ENV !== "development" &&
        /^(admin|volunteer|donor)\.demo@redlink\.test$/i.test(user.email)
      ) {
        res.status(403).json({
          success: false,
          message: "Demo accounts are unavailable",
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
      if (error instanceof errors.JOSEError) {
        res.status(401).json({
          success: false,
          message: "Unauthorized: Invalid or expired access token",
        });
        return;
      }
      console.error("JWT verification unavailable:", error);
      res.status(503).json({
        success: false,
        message: "Authentication service temporarily unavailable",
      });
    }
  };
}

export const requireAuth = createRequireAuth();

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

export const requireVolunteer = (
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

  if (req.user.role !== "volunteer") {
    res.status(403).json({
      success: false,
      message: "Forbidden: Volunteer access required",
    });
    return;
  }

  next();
};
