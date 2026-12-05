// Fuente única de verdad para mostrar el precio de venta en el frontend.
// El backend entrega `precio_venta` ya resuelto para el canal y el día actual.
// La columna legacy `precios_semana` ya no participa en el cálculo.

export const DIAS_SEMANA = [
    'DOMINGO',
    'LUNES',
    'MARTES',
    'MIÉRCOLES',
    'JUEVES',
    'VIERNES',
    'SÁBADO',
]

export function normalizarPreciosSemana(value) {
    const byDay = new Map()

    if (Array.isArray(value)) {
        for (const item of value) {
            byDay.set(Number(item.id), item)
        }
    }

    return DIAS_SEMANA.map((dia, id) => ({
        id,
        dia,
        pu: byDay.get(id)?.pu ?? null,
    }))
}

export function precioVenta(item) {
    if (!item) return null
    return item.precio_venta
}
