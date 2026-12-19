import type { Access, CollectionConfig, GlobalConfig } from 'payload'
import { commissionOperator } from './Team'

const staff: Access = ({ req }) => req.user?.collection === 'admins'

export const Commissions: CollectionConfig = {
  slug: 'commissions',
  labels: { singular: 'Transaksi Komisi', plural: 'Transaksi Komisi' },
  admin: { useAsTitle: 'reference', defaultColumns: ['reference', 'donor', 'occurredAt', 'category', 'amount', 'status'] },
  access: { read: commissionOperator, create: commissionOperator, update: staff, delete: staff },
  fields: [
    { name: 'reference', label: 'Referensi transaksi', type: 'text', required: true, unique: true, maxLength: 120 },
    { name: 'donor', label: 'Nama donor', type: 'text', required: true, maxLength: 120 },
    { name: 'donorCode', label: 'ID donor', type: 'text', required: true, maxLength: 120, admin: { description: 'Gunakan ID yang sama untuk setiap transaksi milik donor yang sama.' } },
    { name: 'occurredAt', label: 'Waktu transaksi', type: 'date', required: true, index: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'category', label: 'Kategori', type: 'select', required: true, options: [{ label: 'Komisi D', value: 'd' }, { label: 'Komisi lainnya', value: 'other' }] },
    { name: 'tm', label: 'TM', type: 'number', min: 0, max: 1_000_000, validate: (value: number | null | undefined) => value == null || (Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000) ? true : 'TM harus berupa bilangan bulat dari 0 sampai 1.000.000.' },
    { name: 'amount', label: 'Komisi (Rp)', type: 'number', required: true, min: 0, max: 1_000_000_000_000, validate: (value: number | null | undefined) => Number.isSafeInteger(value) && value! >= 0 && value! <= 1_000_000_000_000 ? true : 'Masukkan nominal rupiah dalam bilangan bulat yang valid.' },
    { name: 'status', label: 'Status', type: 'select', required: true, defaultValue: 'pending', options: [{ label: 'Tertunda', value: 'pending' }, { label: 'Terkonfirmasi', value: 'confirmed' }, { label: 'Dibatalkan', value: 'cancelled' }] },
  ],
}

export const CommissionSettings: GlobalConfig = {
  slug: 'commission-settings',
  label: 'Target Komisi',
  access: { read: commissionOperator, update: staff },
  fields: [
    { name: 'weeklyTarget', label: 'Target mingguan (Rp)', type: 'number', min: 1, max: 1_000_000_000_000, validate: (value: number | null | undefined) => value == null || (Number.isSafeInteger(value) && value >= 1 && value <= 1_000_000_000_000) ? true : 'Masukkan target rupiah dalam bilangan bulat positif.' },
  ],
}
