import {Router} from "express";
import mongoose from "mongoose";
import Invoice from "../models/Invoice.model.js";
import {requireAuth} from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/",async(req,res)=>{
    const owner = new mongoose.Types.ObjectId(req.user.id);
    const clients = await Invoice.aggregate([
        {$match:{owner,status:{$in:["SENT","PAID"]}}},
        {
            $group:{
                _id:"$clientEmail",
                name:{$last:"$clientName"},
                invoices:{$sum:1},
                paidCents:{$sum:{$cond:[{$eq:["$status","PAID"]},"$amountCents",0]}},
                outstnandingCents:{$sum:{$cond:[{$eq:["$status","SENT"]},"$amountCents",0]}},
                avgDaysToPay:{
                    $avg:{$cond:[{$eq:["$status","PAID"]},{$divide:[{$subtract:["$paidAt","$createdAt"]},86_400_000]},null],
                }
            }
        }
    },
    {$sort:{outstnandingCents:-1}},
    ]);
    res.json(clients);
});

export default router;
