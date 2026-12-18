import { Request, Response } from "express";
import { loadUsers } from "./users.service.js";

const allUsers = async (req: Request, res: Response) => {
    try {
        const users = await loadUsers();
        res.status(200).json(users);
    } catch (error) {
        console.error("Failed to load users:", error);
        res.status(500).json({
            message: "Failed to load users",
        });
    }
}

export default { allUsers
}
