-- Add location and availability to users (for delivery partners)
ALTER TABLE users 
ADD COLUMN latitude DECIMAL(10, 8),
ADD COLUMN longitude DECIMAL(11, 8),
ADD COLUMN is_available BOOLEAN DEFAULT TRUE;

-- Add current location to deliveries for tracking history/live updates
ALTER TABLE deliveries
ADD COLUMN current_latitude DECIMAL(10, 8),
ADD COLUMN current_longitude DECIMAL(11, 8);
