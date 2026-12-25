import { Request, Response } from "express";
import {
  donorSearchQuerySchema,
  publicDonorIdSchema,
  updateOwnProfileSchema,
  usersQuerySchema,
} from "./users.model.js";
import {
  loadUsers,
  loadPublicDonorById,
  searchPublicDonors,
  updateOwnUserProfile,
} from "./users.service.js";

const allUsers = async (req: Request, res: Response) => {
  const parsed = usersQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res
      .status(400)
      .json({
        message: parsed.error.issues[0]?.message ?? "Invalid query parameters",
        errors: parsed.error.issues,
      });
    return;
  }
  try {
    const users = await loadUsers(parsed.data);
    res.status(200).json(users);
  } catch (error) {
    console.error("Failed to load users:", error);
    res.status(500).json({
      message: "Failed to load users",
    });
  }
};

const searchDonors = async (req: Request, res: Response) => {
  const parsed = donorSearchQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res
      .status(400)
      .json({
        message: parsed.error.issues[0]?.message ?? "Invalid search parameters",
        errors: parsed.error.issues,
      });
    return;
  }
  try {
    res.status(200).json(await searchPublicDonors(parsed.data));
  } catch (error) {
    console.error("Failed to search donors:", error);
    res.status(500).json({ message: "Failed to search donors" });
  }
};

const getPublicDonor = async (req: Request, res: Response) => {
  const parsed = publicDonorIdSchema.safeParse(req.params.id);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid donor ID" });
    return;
  }

  try {
    const donor = await loadPublicDonorById(parsed.data);
    if (!donor) {
      res.status(404).json({ message: "Donor profile not available" });
      return;
    }
    res.status(200).json(donor);
  } catch (error) {
    console.error("Failed to load public donor:", error);
    res.status(500).json({ message: "Failed to load donor profile" });
  }
};

const getOwnProfile = async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) {
    res
      .status(401)
      .json({ success: false, message: "Authentication required" });
    return;
  }

  res.status(200).json({
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role,
    status: user.status,
    bloodGroup: user.bloodGroup,
    district: user.district,
    upazila: user.upazila,
    lastDonationDate: user.lastDonationDate,
    donationAvailability: user.donationAvailability,
    temporaryDeferralUntil: user.temporaryDeferralUntil,
    medicalHistory: user.medicalHistory,
    emergencyContact: user.emergencyContact,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  });
};

const updateOwnProfile = async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res
      .status(401)
      .json({ success: false, message: "Authentication required" });
    return;
  }

  const parsed = updateOwnProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid profile data",
      errors: parsed.error.issues,
    });
    return;
  }

  try {
    const user = await updateOwnUserProfile(userId, parsed.data);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    res.status(200).json({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image ?? null,
      role: user.role,
      status: user.status,
      bloodGroup: user.bloodGroup,
      district: user.district,
      upazila: user.upazila,
      lastDonationDate: user.lastDonationDate ?? null,
      medicalHistory: user.medicalHistory ?? null,
      donationAvailability: user.donationAvailability ?? true,
      temporaryDeferralUntil: user.temporaryDeferralUntil ?? null,
      emergencyContact: user.emergencyContact ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith(
        "Donation availability can be enabled on or after",
      )
    ) {
      res.status(400).json({ success: false, message: error.message });
      return;
    }
    console.error("Failed to update own profile:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to update profile" });
  }
};

export default { allUsers, searchDonors, getPublicDonor, getOwnProfile, updateOwnProfile };
