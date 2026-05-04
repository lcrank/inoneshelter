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
            console.log('--- CLEANING AND SEEDING USERS ---');
            // Ensure we have a customer
            const customerId = 'b3807ad2-f396-48aa-b402-3186ba6ca792';
            yield (0, db_1.query)(`
            INSERT INTO users (id, full_name, email, password_hash, role)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (id) DO UPDATE SET password_hash = $4
        `, [customerId, 'John Doe', 'john@example.com', 'password123', 'customer']);
            // Ensure we have a partner
            const partnerId = 'e4a2a111-b222-4333-8444-c555d666e777';
            yield (0, db_1.query)(`
            INSERT INTO users (id, full_name, email, password_hash, role, is_available, latitude, longitude)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (id) DO UPDATE SET password_hash = $4, is_available = $6
        `, [partnerId, 'Test Driver', 'driver@test.com', 'password123', 'delivery_partner', true, 12.9716, 77.5946]);
            console.log('Seeding completed successfully.');
        }
        catch (err) {
            console.error('Seeding failed:', err);
        }
        finally {
            process.exit();
        }
    });
}
seed();
