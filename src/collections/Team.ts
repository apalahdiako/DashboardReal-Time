import type { Access, CollectionConfig } from 'payload'

const cmsAdmin: Access = ({ req }) => req.user?.collection === 'admins'
export const teamMember: Access = ({ req }) => req.user?.collection === 'users'
export const commissionOperator: Access = ({ req }) => req.user?.collection === 'admins' || req.user?.collection === 'users'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Akun Tim', plural: 'Akun Tim' },
  auth: { tokenExpiration: 8 * 60 * 60, useSessions: true, maxLoginAttempts: 5, lockTime: 10 * 60 * 1000 },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'email'] },
  access: {
    admin: () => false,
    create: cmsAdmin,
    read: ({ req }) => req.user?.collection === 'admins' || (req.user?.collection === 'users' && { id: { equals: req.user.id } }),
    update: cmsAdmin,
    delete: cmsAdmin,
  },
  fields: [{ name: 'name', label: 'Nama anggota', type: 'text', required: true, maxLength: 100 }],
}

export const GroupMessages: CollectionConfig = {
  slug: 'group-messages',
  admin: { hidden: true },
  access: {
    read: teamMember,
    create: ({ req }) => req.user?.collection === 'users' && req.context?.teamGroupPost === true,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeValidate: [({ data, req }) => {
      if (req.user?.collection === 'users') return { ...data, author: req.user.id, authorName: req.user.name }
      return data
    }],
  },
  fields: [
    { name: 'author', type: 'relationship', relationTo: 'users', required: true, maxDepth: 0 },
    { name: 'authorName', type: 'text', required: true, maxLength: 100 },
    { name: 'kind', type: 'select', required: true, options: ['chat', 'report'] },
    { name: 'body', type: 'textarea', required: true, maxLength: 3000 },
  ],
}
