"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("../db");
function checkDeliveries() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            console.log('=== CHECKING RECENT DELIVERIES ===');
            const { rows: deliveries } = yield (0, db_1.query)(`
            SELECT d.*, o.status as order_status, u.full_name as partner_name, u.is_available as partner_available
            FROM deliveries d
            JOIN orders o ON d.order_id = o.id
            JOIN users u ON d.partner_id = u.id
            ORDER BY d.created_at DESC
            LIMIT 5
        `);
            if (deliveries.length === 0) {
                console.log('No deliveries found.');
            }
            else {
                console.table(deliveries);
            }
            console.log('\n=== AVAILABLE PARTNERS ===');
            const { rows: partners } = yield (0, db_1.query)(`
            SELECT id, email, full_name, role, is_available
            FROM users
            WHERE role = 'delivery_partner'
        `);
            console.table(partners);
        }
        catch (err) {
            console.error(err);
        }
        finally {
            process.exit();
        }
    });
}
checkDeliveries();
