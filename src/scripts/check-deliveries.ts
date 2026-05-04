import { query } from '../db';

async function checkDeliveries() {
    try {
        console.log('=== CHECKING RECENT DELIVERIES ===');
        const { rows: deliveries } = await query(`
            SELECT d.*, o.status as order_status, u.full_name as partner_name, u.is_available as partner_available
            FROM deliveries d
            JOIN orders o ON d.order_id = o.id
            JOIN users u ON d.partner_id = u.id
            ORDER BY d.created_at DESC
            LIMIT 5
        `);

        if (deliveries.length === 0) {
            console.log('No deliveries found.');
        } else {
            console.table(deliveries);
        }

        console.log('\n=== AVAILABLE PARTNERS ===');
        const { rows: partners } = await query(`
            SELECT id, email, full_name, role, is_available
            FROM users
            WHERE role = 'delivery_partner'
        `);
        console.table(partners);

    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

checkDeliveries();
