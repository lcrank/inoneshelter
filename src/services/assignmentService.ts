import { query } from '../db';

// Simple distance calculation (Haversine formula could be used here, but using simple Euclidean for prototype)
// In real app, use PostGIS: ST_Distance(point(lon, lat), point(lon, lat))
export async function assignPartnerToOrder(orderId: string, vendorLat: number, vendorLng: number) {
  try {
    // 1. Find nearest available partner
    // We simulate "nearest" by just picking the first available partner for now
    // In production, add: ORDER BY ((latitude - $1)^2 + (longitude - $2)^2) ASC
    const { rows: partners } = await query(`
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
    await query(`
      INSERT INTO deliveries (order_id, partner_id, status)
      VALUES ($1, $2, 'assigned')
    `, [orderId, partner.id]);

    // 3. Mark Partner as Busy (Unavailable)
    await query(`
      UPDATE users SET is_available = FALSE WHERE id = $1
    `, [partner.id]);

    console.log(`[AutoAssign] Order ${orderId} assigned to ${partner.full_name}`);
    return partner;

  } catch (err) {
    console.error('[AutoAssign] Failed:', err);
    return null;
  }
}
