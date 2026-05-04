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
exports.assignPartnerToOrder = assignPartnerToOrder;
const db_1 = require("../db");
// Simple distance calculation (Haversine formula could be used here, but using simple Euclidean for prototype)
// In real app, use PostGIS: ST_Distance(point(lon, lat), point(lon, lat))
function assignPartnerToOrder(orderId, vendorLat, vendorLng) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            // 1. Find nearest available partner
            // We simulate "nearest" by just picking the first available partner for now
            // In production, add: ORDER BY ((latitude - $1)^2 + (longitude - $2)^2) ASC
            const { rows: partners } = yield (0, db_1.query)(`
      SELECT id, full_name, email 
      FROM users 
      WHERE role = 'delivery_partner' 
      AND is_available = TRUE 
      LIMIT 1
    `);
            if (partners.length === 0) {
                console.log(`[AutoAssign] No partners available for Order ${orderId}`);
                return null;
            }
            const partner = partners[0];
            // 2. Create Delivery Record
            yield (0, db_1.query)(`
      INSERT INTO deliveries (order_id, partner_id, status)
      VALUES ($1, $2, 'assigned')
    `, [orderId, partner.id]);
            // 3. Mark Partner as Busy (Unavailable)
            yield (0, db_1.query)(`
      UPDATE users SET is_available = FALSE WHERE id = $1
    `, [partner.id]);
            console.log(`[AutoAssign] Order ${orderId} assigned to ${partner.full_name}`);
            return partner;
        }
        catch (err) {
            console.error('[AutoAssign] Failed:', err);
            return null;
        }
    });
}
