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
function run() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            console.log('--- USERS ---');
            const users = yield (0, db_1.query)('SELECT id, full_name, role FROM users LIMIT 3');
            console.log(users.rows);
            console.log('--- VENDORS ---');
            const vendors = yield (0, db_1.query)('SELECT id, business_name FROM vendors LIMIT 3');
            console.log(vendors.rows);
            console.log('--- PRODUCTS ---');
            const products = yield (0, db_1.query)('SELECT id, name, price FROM products LIMIT 3');
            console.log(products.rows);
        }
        catch (err) {
            console.error(err);
        }
        finally {
            process.exit();
        }
    });
}
run();
