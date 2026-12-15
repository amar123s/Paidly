import Invoice from "../models/Invoice.model.js";
import z from "zod";
import { Router } from "express";
import { invoiceQueue } from "../queue/invoice.queue.js";
import { requireAuth } from "../middleware/auth.js";
import { cancelInvoice } from "../services/paypal/invoice.js";
import AgentAction from "../models/AgentAction.js"

const router = Router();

router.use((req, res, next) => { console.log("invoice router hit, auth header:", req.headers.authorization); next(); });
router.use(requireAuth);

const createSchema= z.object({
    clientName:z.string().min(1),
    clientEmail:z.string().email(),
    itemName:z.string().min(1),
    amountCents:z.number().int().positive(),
    note:z.string().max(500).optional(),
    dueDate:z.coerce.date().optional(),
});

router.post("/",async(req,res)=>{
    const data = createSchema.parse(req.body);
    const invoice= await Invoice.create({...data,owner:req.user.id});
    res.status(201).json(invoice)
});

router.get("/",async(req,res)=>{
    res.json(await Invoice.find({owner:req.user.id}).sort({createdAt:-1}));
});

router.get("/:id",async(req,res)=>{
    const invoice= await Invoice.findOne({_id:req.params.id,owner:req.user.id});
    if(!invoice) return res.status(404).json({error:"Not Found"});
    res.json(invoice);
});

//Approve : DRAFT -> APPROVED,then enqueue the send job.
router.post("/:id/approve",async(req,res)=>{
    const invoice = await Invoice.findOneAndUpdate(
        {_id:req.params.id,owner:req.user.id,status:"DRAFT"},
        {status:"APPROVED"},
        {new:true},
    );
    if(!invoice) return res.status(409).json({error:"Invoice is not a draft"});

    await invoiceQueue.add("send-invoice",
        {invoiceId:invoice._id.toString()},
        {jobId:`send-${invoice._id}`,attempts:3,backoff:{type:"exponential",delay:5000}}  
    );
    res.json(invoice)
});

router.delete("/:id",async(req,res)=>{
    const filter = {_id:req.params.id , owner:req.user.id};
    const removed = await Invoice.findOneAndDelete({...filter,status:{ $in: ["DRAFT", "FAILED"] }});
    if(removed) return res.json({deleted:true});
    
    const invoice =await Invoice.findOne({...filter,status:"SENT"});
    if(!invoice){
        const exists= await Invoice.exists(filter);
        return res.status(exists?409:404)
        .json({error: exists ? "This invoice can no longer be removed" : "Not found"})
    }
    try{ 
        await cancelInvoice(invoice.paypalInvoiceId);
    }catch(err){
        console.error("PayPAl Cancel Failed:",err.message);
        return res.status(409).json({ error: "PayPal could not cancel it. It may already be paid." })
    }

    invoice.status="CANCELLED";
    await invoice.save();
    await AgentAction.updateMany({invoice: invoice._id, status: "PENDING" }, { status: "REJECTED"});
    res.json({cancelled:true})
});


export default router;