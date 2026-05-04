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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const pg_1 = require("pg");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
const runSchema = () => __awaiter(void 0, void 0, void 0, function* () {
    const config = process.env.DATABASE_URL
        ? {
            connectionString: process.env.DATABASE_URL,
            ssl: { rejectUnauthorized: false },
        }
        : {
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD,
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '5432'),
            database: process.env.DB_NAME,
        };
    console.log(`[Init] Connecting to database...`);
    const client = new pg_1.Client(config);
    try {
        const start = Date.now();
        yield client.connect();
        console.log(`[Init] Connected in ${Date.now() - start}ms.`);
        console.log(`[Init] Running schema...`);
        let schemaPath = path_1.default.resolve(__dirname, '../db/schema.sql');
        if (!fs_1.default.existsSync(schemaPath)) {
            schemaPath = path_1.default.resolve(__dirname, '../../src/db/schema.sql');
        }
        console.log(`[Init] Using schema from: ${schemaPath}`);
        const schemaSql = fs_1.default.readFileSync(schemaPath, 'utf8');
        yield client.query(schemaSql);
        console.log('[Init] Schema executed successfully. Tables created.');
    }
    catch (err) {
        console.error('[Init] Error executing schema:', err);
        process.exit(1);
    }
    finally {
        yield client.end();
    }
});
runSchema();
