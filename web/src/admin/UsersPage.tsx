import { useState } from 'react';
import { api } from '../api/client';
import type { Schemas } from '../api/types';
import { can } from '../auth/access';
import { useAuth } from '../auth/auth-context';
import { StatusBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PagedTable } from '../components/DataTable';
import { FilterSelect, SearchBox, SelectField } from '../components/fields';
import { Modal } from '../components/Modal';
import { Alert, PageHeader } from '../components/states';
import { useToast } from '../components/toast-context';
import { formatDate, formatDateTime, titleCase } from '../lib/format';
import { useForm } from '../lib/useForm';
import { useDebounced, usePages } from '../lib/useQuery';

type AdminUser = Schemas['AdminUser'];

const ROLES = [
  { value: '', label: 'All' },
  { value: 'customer', label: 'Customer' },
  { value: 'business_owner', label: 'Business owner' },
  { value: 'admin', label: 'Admin' },
  { value: 'super_admin', label: 'Super admin' },
] as const;

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
] as const;

const ADMIN_ROLES = [
  { value: 'none', label: 'No admin access' },
  { value: 'admin', label: 'Admin' },
  { value: 'super_admin', label: 'Super admin' },
] as const;
type AdminRole = (typeof ADMIN_ROLES)[number]['value'];

const adminRole = ({ roles }: AdminUser): AdminRole =>
  roles.includes('super_admin') ? 'super_admin' : roles.includes('admin') ? 'admin' : 'none';

export default function UsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [role, setRole] = useState<(typeof ROLES)[number]['value']>('');
  const [status, setStatus] = useState<(typeof STATUSES)[number]['value']>('');
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim());
  const [suspending, setSuspending] = useState<AdminUser>();
  const [promoting, setPromoting] = useState<AdminUser>();
  const managesAdmins = can(me ?? null, 'admins.manage');
  const pages = usePages(
    (cursor) =>
      api.get('/admin/users', {
        query: {
          ...(cursor && { cursor }),
          ...(role && { role }),
          ...(status && { status }),
          ...(q && { q }),
        },
      }),
    [role, status, q],
  );

  return (
    <>
      <PageHeader title="Users" />
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchBox label="Search name, email or phone" value={search} onChange={setSearch} />
        <FilterSelect label="Role" value={role} onChange={setRole} options={ROLES} />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={STATUSES} />
      </div>
      <PagedTable
        pages={pages}
        caption="Users"
        empty="No users found"
        keyOf={(row) => row.id}
        columns={[
          {
            header: 'User',
            cell: (row) => (
              <>
                <span className="font-semibold">{row.fullName}</span>
                <span className="block text-sm text-muted">
                  {[row.email, row.phone].filter(Boolean).join(', ')}
                </span>
              </>
            ),
          },
          { header: 'Roles', cell: (row) => row.roles.map(titleCase).join(', ') },
          { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
          {
            header: 'Joined',
            cell: (row) => (
              <span className="text-sm">
                {formatDate(row.createdAt)}
                <span className="block text-muted">
                  {row.lastLoginAt
                    ? `Last login ${formatDateTime(row.lastLoginAt)}`
                    : 'Never logged in'}
                </span>
              </span>
            ),
          },
          {
            header: 'Actions',
            cell: (row) => {
              if (row.id === me?.id) return <span className="text-sm text-muted">You</span>;
              // The server also refuses changes to administrators without admins.manage.
              if (adminRole(row) !== 'none' && !managesAdmins) return null;
              return (
                <div className="flex flex-wrap gap-1">
                  <Button
                    small
                    variant="secondary"
                    aria-label={`${row.status === 'active' ? 'Suspend' : 'Restore'} ${row.fullName}`}
                    onClick={() => setSuspending(row)}
                  >
                    {row.status === 'active' ? 'Suspend' : 'Restore'}
                  </Button>
                  {managesAdmins && (
                    <Button
                      small
                      variant="ghost"
                      aria-label={`Change admin role of ${row.fullName}`}
                      onClick={() => setPromoting(row)}
                    >
                      Admin role
                    </Button>
                  )}
                </div>
              );
            },
          },
        ]}
      />
      {suspending && (
        <ConfirmDialog
          title={`${suspending.status === 'active' ? 'Suspend' : 'Restore'} ${suspending.fullName}?`}
          confirmLabel={suspending.status === 'active' ? 'Suspend' : 'Restore'}
          danger={suspending.status === 'active'}
          onClose={() => setSuspending(undefined)}
          onConfirm={async () => {
            const next = suspending.status === 'active' ? 'suspended' : 'active';
            await api.post('/admin/users/{id}/status', {
              params: { id: suspending.id },
              body: { status: next },
            });
            toast(next === 'active' ? 'User restored' : 'User suspended');
            void pages.reload();
          }}
        >
          {suspending.status === 'active'
            ? 'They will be signed out everywhere and cannot log in.'
            : 'They will be able to log in again.'}
        </ConfirmDialog>
      )}
      {promoting && (
        <RoleDialog
          user={promoting}
          onClose={() => setPromoting(undefined)}
          onSaved={() => void pages.reload()}
        />
      )}
    </>
  );
}

function RoleDialog({
  user,
  onClose,
  onSaved,
}: {
  user: AdminUser;
  onClose: () => void;
  onSaved: () => void;
}) {
  const form = useForm<{ role: AdminRole }>({ role: adminRole(user) });
  const toast = useToast();
  return (
    <Modal title={`Admin role of ${user.fullName}`} onClose={onClose}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.submit(async (body) => {
          await api.put('/admin/users/{id}/admin-role', { params: { id: user.id }, body });
          toast('Admin role saved');
          onSaved();
          onClose();
        })}
      >
        <SelectField
          label="Role"
          hint="Super admins can also manage other administrators."
          {...form.bind('role')}
          options={ADMIN_ROLES}
        />
        {form.formError && <Alert>{form.formError}</Alert>}
        <Button type="submit" busy={form.busy}>
          Save role
        </Button>
      </form>
    </Modal>
  );
}
