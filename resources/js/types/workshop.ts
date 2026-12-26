export type WorkshopStatus =
    | 'queued'
    | 'in_progress'
    | 'done'
    | 'picked_up'
    | 'cancelled';

export type WorkshopVehicleOption = {
    id: number;
    plate_number: string;
    vehicle_type: string;
    brand: string | null;
    model: string | null;
    year?: string | null;
    color?: string | null;
    last_km: number;
    notes?: string | null;
    customer_id?: number | null;
    customer_name?: string | null;
    customer_phone?: string | null;
    work_orders_count?: number;
    recent_services?: {
        id: number;
        wo_number: string;
        complaint: string;
        status: string;
        subtotal: number;
        odometer_km: number | null;
        created_at: string | null;
    }[];
};

export type WorkshopMechanicOption = {
    id: number;
    name: string;
    phone?: string | null;
    specialty: string | null;
    commission_percent: number;
    is_active?: boolean;
    jobs_count?: number;
    service_revenue?: number;
    total_commission?: number;
};

export type WorkshopCatalogItemOption = {
    id: number;
    name: string;
    item_type: 'product' | 'service' | string;
    unit: string;
    cost_price: number;
    sell_price: number;
    stock_qty: number;
};

export type WorkshopWorkOrderLine = {
    id: number;
    item_id: number | null;
    item_name: string;
    line_type: 'service' | 'part' | string;
    unit: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
    mechanic_name: string | null;
    commission_amount: number;
};

export type WorkshopWorkOrderRecord = {
    id: number;
    wo_number: string;
    plate_number: string;
    vehicle_label: string | null;
    customer_name: string;
    customer_phone: string | null;
    mechanic_id: number | null;
    mechanic_name: string;
    odometer_km: number | null;
    complaint: string;
    diagnosis: string | null;
    status: WorkshopStatus | string;
    service_total: number;
    parts_total: number;
    subtotal: number;
    commission_amount: number;
    invoice_number: string | null;
    created_at: string | null;
    paid_at: string | null;
    items: WorkshopWorkOrderLine[];
};
