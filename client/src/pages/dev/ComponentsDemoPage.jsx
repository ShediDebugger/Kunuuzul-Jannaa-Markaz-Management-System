import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Input,
  Select,
  Textarea,
  FormField,
  Card,
  PageHeader,
  StatusBadge,
  DataTable,
  Pagination,
  Dialog,
  useToast,
  LoadingState,
  EmptyState,
  ErrorState,
  LanguageSwitch,
  CalendarSwitch,
  NoAccess,
  Skeleton,
  DatePicker,
} from '../../components/ui';

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-neutral-900">{title}</h2>
      <Card className="space-y-4">{children}</Card>
    </section>
  );
}

const SAMPLE_ROWS = [
  { id: 1, student: 'Amina Ibrahim', status: 'active', amount: '400.00' },
  { id: 2, student: 'Bilal Jamal', status: 'pending', amount: '250.00' },
  { id: 3, student: 'Sumayya Jamal', status: 'blocked', amount: '0.00' },
];

export default function ComponentsDemoPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [page, setPage] = useState(1);
  const [inputValue, setInputValue] = useState('');
  const [selectValue, setSelectValue] = useState('active');
  const [textareaValue, setTextareaValue] = useState('');

  const columns = [
    { key: 'student', header: t('nav.students') },
    {
      key: 'status',
      header: t('common.status'),
      render: (row) => <StatusBadge status={row.status} />,
    },
    { key: 'amount', header: t('fees.amount'), className: 'text-end' },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader title={t('dev.title')} subtitle={t('dev.subtitle')} />
        <div className="flex flex-wrap items-center gap-2">
          <CalendarSwitch />
          <LanguageSwitch />
        </div>
      </div>

      <Section title="Button">
        <div className="flex flex-wrap items-center gap-2">
          <Button>primary</Button>
          <Button variant="secondary">secondary</Button>
          <Button variant="ghost">ghost</Button>
          <Button variant="danger">danger</Button>
          <Button variant="accent">accent</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">sm</Button>
          <Button size="md">md</Button>
          <Button size="lg">lg</Button>
          <Button loading>loading</Button>
          <Button disabled>disabled</Button>
        </div>
      </Section>

      <Section title="Input / Select / Textarea / FormField">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="demo-input" label="Input" hint="hint text">
            <Input
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
              placeholder={t('common.search')}
            />
          </FormField>
          <FormField id="demo-input-error" label="Input (error)" error="error text" required>
            <Input defaultValue="value" invalid />
          </FormField>
          <FormField id="demo-select" label="Select">
            <Select value={selectValue} onChange={(event) => setSelectValue(event.target.value)}>
              <option value="active">{t('common.active')}</option>
              <option value="inactive">{t('common.inactive')}</option>
              <option value="blocked">{t('common.blocked')}</option>
            </Select>
          </FormField>
          <FormField id="demo-textarea" label="Textarea">
            <Textarea
              value={textareaValue}
              onChange={(event) => setTextareaValue(event.target.value)}
              placeholder={t('common.filter')}
            />
          </FormField>
          <FormField id="demo-disabled" label="Disabled">
            <Input disabled defaultValue="disabled" />
          </FormField>
        </div>
      </Section>

      <Section title="StatusBadge / NoAccess">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status="active" />
          <StatusBadge status="pending" />
          <StatusBadge status="blocked" />
          <StatusBadge status="approved" />
          <StatusBadge status="info" />
        </div>
        <NoAccess />
      </Section>

      <Section title="DataTable (table on md+, cards on phone)">
        <DataTable columns={columns} rows={SAMPLE_ROWS} />
        <h3 className="text-base font-semibold text-neutral-800">loading</h3>
        <DataTable columns={columns} rows={[]} loading />
        <h3 className="text-base font-semibold text-neutral-800">empty</h3>
        <DataTable columns={columns} rows={[]} />
      </Section>

      <Section title="Pagination">
        <Pagination page={page} limit={10} total={45} onPageChange={setPage} />
      </Section>

      <Section title="Dialog / Toast">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setDialogOpen(true)}>dialog</Button>
          <Button variant="secondary" onClick={() => showToast('success toast', 'success')}>
            success
          </Button>
          <Button variant="secondary" onClick={() => showToast('error toast', 'error')}>
            error
          </Button>
          <Button variant="secondary" onClick={() => showToast('info toast', 'info')}>
            info
          </Button>
        </div>
      </Section>

      <Section title="LoadingState / Skeleton / EmptyState / ErrorState">
        <div className="grid gap-4 lg:grid-cols-3">
          <LoadingState />
          <LoadingState variant="card" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-10 w-10 rounded-pill" />
          </div>
          <EmptyState />
          <ErrorState onRetry={() => showToast('retry', 'info')} />
          <EmptyState
            description="description text"
            action={<Button size="sm">{t('common.create')}</Button>}
          />
        </div>
      </Section>

      <Section title="DatePicker (uses the selected calendar)">
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            { key: 'normal', error: undefined, disabled: false },
            { key: 'error', error: t('date_picker.invalid_date'), disabled: false },
            { key: 'disabled', error: undefined, disabled: true },
          ].map((config) => (
            <DatePicker
              key={config.key}
              id={`demo-date-${config.key}`}
              label={t('date_picker.equivalent')}
              error={config.error}
              value={config.key === 'disabled' ? '2026-09-11' : ''}
              onChange={() => {}}
              disabled={config.disabled}
            />
          ))}
        </div>
      </Section>

      <Dialog
        open={dialogOpen}
        title="Confirm"
        description="Dialog description"
        onCancel={() => setDialogOpen(false)}
        onConfirm={() => {
          setDialogOpen(false);
          showToast('confirmed', 'success');
        }}
        reasonField={{
          id: 'demo-reason',
          label: 'Reason',
          placeholder: 'Reason',
          value: reason,
          onChange: (event) => setReason(event.target.value),
        }}
      />
    </div>
  );
}
