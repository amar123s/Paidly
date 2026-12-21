import { Queue } from "bullmq";
import connection from "../config/Redis.js";

export const invoiceQueue= new Queue("invoices",{connection});
