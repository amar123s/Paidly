import "dotenv/config";
import { Worker } from "bullmq";
import connection from "../config/Redis.js";
import { ConnectDB } from "../config/Database.js";
import Invoice from "../models/Invoice.model.js";
import { createAndSendInvoice } from "../services/paypal/invoice.js";
import mongoose from "mongoose";

if (mongoose.connection.readyState===0) await ConnectDB();

const worker = new Worker(
    "invoices", async(job)=>{
        const invoice =  await Invoice.findById(job.data.invoiceId);
        if(!invoice || invoice.status === "SENT") return;

        invoice.status = "SENDING";
        await invoice.save();

        const paypalInvoiceId=await createAndSendInvoice({
            requestId:invoice.requestId,
            recipientEmail:invoice.clientEmail,
            recipientName:invoice.clientName,
            itemName:invoice.itemName,
            amount:(invoice.amountCents/100).toFixed(2),
            note:invoice.note,
            dueDate:invoice.dueDate,
        });

        invoice.paypalInvoiceId=paypalInvoiceId;
        invoice.status="SENT";
        await invoice.save();
    },
    {connection,concurrency:5}
);

worker.on("FAILED",async(job,err)=>{
    console.error("Job failed",job?.id,err.message);
    if(job && job.attemptsMade >= job.opts.attempts){
        await Invoice.findByIdAndUpdate(job.data.invoiceId,{status:"failed"});
    }
});

worker.on("error",(err)=>console.error("Worker error",err));

if(!process.env.INLINE_WORKERS){
    const shutdown= async()=>{
        await worker.close();
        await mongoose.connection.close();
        process.exit(0);    
    };
    process.on("SIGTERM",shutdown);
    process.on("SIGINT",shutdown);
}