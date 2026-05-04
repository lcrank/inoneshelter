import { query } from '../db';

async function completeDeliveries() {
    try {
        console.log('=== COMPLETING ALL PENDING DELIVERIES ===');
        const { rows } = await query(`
            UPDATE deliveries 
            SET status = 'completed'
            WHERE status != 'completed'
            RETURNING id, partner_id, order_id
        `);

        console.log(`Updated ${rows.length} deliveries to 'completed'.`);

        for (const row of rows) {
            await query("UPDATE orders SET status = 'delivered' WHERE id = $1", [row.order_id]);
            await query("UPDATE users SET is_available = TRUE WHERE id = $1", [row.partner_id]);
        }

        console.log('Done.');

    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

completeDeliveries();
