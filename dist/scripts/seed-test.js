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
function seed() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const vendorId = 'f03b20e1-54f8-46c7-b0ef-bf503203d885'; // Pizza Palace
            const productId = 'd89c4456-e918-47c1-8848-038290312345'; // Custom UUID for test
            console.log('--- SEEDING PRODUCT ---');
            yield (0, db_1.query)(`
            INSERT INTO products (id, vendor_id, name, description, price, category)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (id) DO NOTHING
        `, [productId, vendorId, 'Margherita Pizza', 'Classic tomato and mozzarella', 12.99, 'Pizza']);
            const partnerId = 'e4a2a111-b222-4333-8444-c555d666e777'; // Test Partner
            console.log('--- SEEDING PARTNER ---');
            yield (0, db_1.query)(`
            INSERT INTO users (id, full_name, email, password_hash, role, is_available, latitude, longitude)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (id) DO NOTHING
        `, [partnerId, 'Test Driver', 'driver@test.com', 'hashed_password', 'delivery_partner', true, 0, 0]);
            console.log('Partner seeded successfully.');
        }
        catch (err) {
            console.error(err);
        }
        finally {
            process.exit();
        }
    });
}
seed();
