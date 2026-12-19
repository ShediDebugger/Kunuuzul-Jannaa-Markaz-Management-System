import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CreditCard,
  Receipt,
  FileText,
  DollarSign,
  Calendar,
  Search,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Printer,
  RotateCcw,
  PlusCircle,
  ShieldAlert,
  UserCheck,
  X,
  Layers,
  Phone,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { CALENDAR_TYPES, parseEthiopianDateInput } from '../utils/calendar';

const createIdempotencyKey = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `payment-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
};

const currentBillingMonth = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

const formatCoveredMonths = (months = []) => months.map((month) => {
  const period = month.period_month || `${month.month_number}`;
  const snapshot = month.fee_amount_snapshot == null
    ? ''
    : ` — ${Number(month.fee_amount_snapshot).toFixed(2)} ETB`;
  return `${period}${snapshot}`;
}).join(', ');

const isValidPaymentAmountInput = (value) =>
  /^\d+(?:\.\d{1,2})?$/.test(value) &&
  Number.isFinite(Number(value)) &&
  Number(value) >= 0.01 &&
  Number(value) <= 99999999.99;

export default function FeesPage() {
  const { t } = useTranslation();
  const { hasRole, user } = useAuth();
  const { formatDateWithPref, calendar } = useSettings();

  const [activeTab, setActiveTab] = useState(
    user?.role === 'parent' ? 'receipts' : user?.role === 'reception' ? 'free' : 'record'
  );

  // Reference Data
  const [students, setStudents] = useState([]);
  const [levels, setLevels] = useState([]);
  const [feePlans, setFeePlans] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [feePlanSessionId, setFeePlanSessionId] = useState('');
  const [feePlanAmount, setFeePlanAmount] = useState('');
  const [feePlanValidFrom, setFeePlanValidFrom] = useState('');
  const [savingFeePlan, setFeePlanSaving] = useState(false);
  const [referencesLoading, setReferencesLoading] = useState(false);
  const [referencesError, setReferencesError] = useState('');
  const [referencesLoaded, setReferencesLoaded] = useState(false);

  // Notifications
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // 1. Record Payment Form State
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [paymentStudentSearch, setPaymentStudentSearch] = useState('');
  const [paymentStudents, setPaymentStudents] = useState([]);
  const [paymentStudentsLoading, setPaymentStudentsLoading] = useState(false);
  const [paymentStudentsError, setPaymentStudentsError] = useState('');
  const [paymentStudentPage, setPaymentStudentPage] = useState(1);
  const [paymentStudentTotalPages, setPaymentStudentTotalPages] = useState(1);
  const [paymentStudentRetry, setPaymentStudentRetry] = useState(0);
  const paymentStudentRequestId = useRef(0);
  const [studentFeeInfo, setStudentFeeInfo] = useState(null);
  const [studentFeeError, setStudentFeeError] = useState('');
  const [studentFeeLoading, setStudentFeeLoading] = useState(false);
  const [studentFeeRetry, setStudentFeeRetry] = useState(0);
  const [applyingCreditId, setApplyingCreditId] = useState(null);
  const [creditLedger, setCreditLedger] = useState({ balance: 0, entries: [] });
  const [creditLedgerLoading, setCreditLedgerLoading] = useState(false);
  const [creditLedgerError, setCreditLedgerError] = useState('');
  const [correctionModal, setCorrectionModal] = useState(null);
  const [correctionAmount, setCorrectionAmount] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [reversalModal, setReversalModal] = useState(null);
  const [reversalCreditReason, setReversalCreditReason] = useState('');
  const creditUsageAttempts = useRef(new Map());
  const [billingMonth, setBillingMonth] = useState(currentBillingMonth);
  const paymentAttempt = useRef(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [payerName, setPayerName] = useState('');
  const [payerRelationship, setPayerRelationship] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [ethiopianPaymentDateInput, setEthiopianPaymentDateInput] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [justRecordedReceipt, setJustRecordedReceipt] = useState(null);

  const handleApplyCredit = async (credit) => {
    const payload = {
      student_id: Number(selectedStudentId),
      credit_id: Number(credit.id),
      billing_month: billingMonth,
    };
    const signature = JSON.stringify(payload);
    if (!creditUsageAttempts.current.has(signature)) {
      creditUsageAttempts.current.set(signature, createIdempotencyKey());
    }
    setApplyingCreditId(Number(credit.id));
    setError('');
    try {
      const response = await api.fees.applyCredit({
        ...payload,
        usage_request_key: creditUsageAttempts.current.get(signature),
      });
      creditUsageAttempts.current.delete(signature);
      setSuccess(
        `${Number(response.data.amount_used).toFixed(2)} ETB credit applied to ${billingMonth}. ` +
        'No cash payment or receipt was created.'
      );
      setStudentFeeRetry((attempt) => attempt + 1);
    } catch (err) {
      setError(err.message || 'Failed to apply student credit');
    } finally {
      setApplyingCreditId(null);
    }
  };

  // 2. Receipts History State
  const [payments, setPayments] = useState([]);
  const [receiptSearch, setReceiptSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [paymentsError, setPaymentsError] = useState('');
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentTotalPages, setPaymentTotalPages] = useState(1);
  const paymentRequestId = useRef(0);
  const [viewingReceipt, setViewingReceipt] = useState(null);

  // Reversal Modal
  const [isReverseModalOpen, setIsReverseModalOpen] = useState(false);
  const [reversalTarget, setReversalTarget] = useState(null);
  const [reversalReason, setReversalReason] = useState('');
  const [reversalError, setReversalError] = useState('');

  // 3. Unpaid List State
  const [unpaidMonth, setUnpaidMonth] = useState(currentBillingMonth);
  const [unpaidLevelId, setUnpaidLevelId] = useState('');
  const [unpaidData, setUnpaidData] = useState({ students: [], total_unpaid_amount: 0 });
  const [loadingUnpaid, setLoadingUnpaid] = useState(false);
  const [unpaidError, setUnpaidError] = useState('');

  // 4. Daily Cashier Summary State
  const [summaryDate, setSummaryDate] = useState(new Date().toISOString().split('T')[0]);
  const [dailySummary, setDailySummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  // 5. Free Student Requests State
  const [freeRequests, setFreeRequests] = useState([]);
  const [loadingFreeRequests, setLoadingFreeRequests] = useState(false);
  const [freeRequestsError, setFreeRequestsError] = useState('');
  const [freeStudentId, setFreeStudentId] = useState('');
  const [freeReason, setFreeReason] = useState('');
  const [freeType, setFreeType] = useState('');
  const [freeEffectiveFrom, setFreeEffectiveFrom] = useState(`${currentBillingMonth()}-01`);
  const [freeEffectiveTo, setFreeEffectiveTo] = useState('');
  const [isNewFreeModalOpen, setIsNewFreeModalOpen] = useState(false);

  // Fetch initial references
  const fetchReferences = useCallback(async () => {
    setReferencesLoading(true);
    setReferencesError('');
    setReferencesLoaded(false);
    setStudents([]);
    setLevels([]);
    setFeePlans([]);
    try {
      if (user?.role === 'parent') return;
      const [stuRes, lvlRes, sessionRes, plansRes] = await Promise.all([
        api.students.getAll({ limit: 100, status: 'active' }),
        api.academics.getLevels(),
        api.academics.getSessions(),
        ['admin', 'cashier'].includes(user?.role) ? api.fees.getPlans() : Promise.resolve({ data: [] }),
      ]);
      setStudents(stuRes.data.students);
      setLevels(lvlRes.data);
      setSessions(sessionRes.data);
      setFeePlans(plansRes.data);
    } catch (err) {
      setStudents([]);
      setLevels([]);
      setSessions([]);
      setFeePlans([]);
      setReferencesError(t('fees.references_error'));
    } finally {
      setReferencesLoading(false);
      setReferencesLoaded(true);
    }
  }, [t, user?.role]);

  useEffect(() => {
    fetchReferences();
  }, [fetchReferences]);

  const fetchPaymentStudents = useCallback(async () => {
    const requestId = ++paymentStudentRequestId.current;
    setPaymentStudentsLoading(true);
    setPaymentStudentsError('');
    setPaymentStudents([]);
    try {
      const response = await api.students.getAll({
        search: paymentStudentSearch.trim() || undefined,
        status: 'active',
        page: paymentStudentPage,
        limit: 20,
      });
      if (requestId !== paymentStudentRequestId.current) return;
      setPaymentStudents(response.data.students);
      setPaymentStudentTotalPages(Math.max(1, Number(response.data.totalPages) || 1));
    } catch (err) {
      if (requestId !== paymentStudentRequestId.current) return;
      setPaymentStudents([]);
      setPaymentStudentTotalPages(1);
      setPaymentStudentsError(t('fees.student_search_error'));
    } finally {
      if (requestId === paymentStudentRequestId.current) setPaymentStudentsLoading(false);
    }
  }, [paymentStudentPage, paymentStudentSearch, t]);

  useEffect(() => {
    const timer = window.setTimeout(fetchPaymentStudents, 300);
    return () => window.clearTimeout(timer);
  }, [fetchPaymentStudents, paymentStudentRetry]);

  // Fetch student fee info when selected
  useEffect(() => {
    if (!selectedStudentId) {
      setSelectedStudent(null);
      setStudentFeeInfo(null);
      setStudentFeeError('');
      setPaymentAmount('');
      return;
    }
    const loadFeeInfo = async () => {
      setStudentFeeLoading(true);
      setStudentFeeError('');
      try {
        const res = await api.fees.getStudentFee(selectedStudentId, {
          billing_month: billingMonth,
        });
        setStudentFeeInfo(res.data);
        setPaymentAmount(res.data.outstanding_amount == null ? '' : String(res.data.outstanding_amount));
      } catch (err) {
        setStudentFeeInfo(null);
        setStudentFeeError(t('fees.student_fee_error'));
      } finally {
        setStudentFeeLoading(false);
      }
    };
    loadFeeInfo();
  }, [selectedStudentId, billingMonth, studentFeeRetry, t]);

  // Load Tab-specific data
  const loadPayments = useCallback(async () => {
    const requestId = ++paymentRequestId.current;
    setLoadingPayments(true);
    setPaymentsError('');
    setPayments([]);
    try {
      const res = await api.fees.getAllPayments({
        search: receiptSearch.trim() || undefined,
        payment_method: methodFilter || undefined,
        payment_date: dateFilter || undefined,
        page: paymentPage,
        limit: 20,
      });
      if (requestId !== paymentRequestId.current) return;
      setPayments(res.data.payments);
      setPaymentTotalPages(Math.max(1, Number(res.data.totalPages) || 1));
    } catch (err) {
      if (requestId !== paymentRequestId.current) return;
      setPayments([]);
      setPaymentTotalPages(1);
      setPaymentsError(t('fees.payments_error'));
    } finally {
      if (requestId === paymentRequestId.current) setLoadingPayments(false);
    }
  }, [dateFilter, methodFilter, paymentPage, receiptSearch, t]);

  useEffect(() => {
    if (activeTab === 'receipts') {
      const timer = window.setTimeout(loadPayments, 300);
      return () => window.clearTimeout(timer);
    } else if (activeTab === 'unpaid') {
      loadUnpaidList();
    } else if (activeTab === 'daily') {
      loadDailySummary();
    } else if (activeTab === 'free') {
      loadFreeRequests();
    }
  }, [activeTab, unpaidMonth, unpaidLevelId, summaryDate, loadPayments]);

  const loadUnpaidList = async () => {
    setLoadingUnpaid(true);
    setUnpaidError('');
    setUnpaidData({ students: [], total_unpaid_amount: 0 });
    try {
      const res = await api.fees.getUnpaidList({
        billing_month: unpaidMonth,
        level_id: unpaidLevelId || undefined,
      });
      setUnpaidData(res.data);
    } catch (err) {
      setUnpaidError(t('fees.unpaid_error'));
    } finally {
      setLoadingUnpaid(false);
    }
  };

  const loadDailySummary = async () => {
    setLoadingSummary(true);
    setSummaryError('');
    setDailySummary(null);
    try {
      const res = await api.fees.getDailySummary(summaryDate);
      setDailySummary(res.data);
    } catch (err) {
      setDailySummary(null);
      setSummaryError(t('fees.request_failed'));
    } finally {
      setLoadingSummary(false);
    }
  };

  const loadFreeRequests = async () => {
    setLoadingFreeRequests(true);
    setFreeRequestsError('');
    setFreeRequests([]);
    try {
      const res = await api.fees.getFreeRequests();
      setFreeRequests(res.data);
    } catch (err) {
      setFreeRequests([]);
      setFreeRequestsError(t('fees.request_failed'));
    } finally {
      setLoadingFreeRequests(false);
    }
  };

  const handleSaveFeePlan = async (e) => {
    e.preventDefault();
    setSuccess('');
    setError('');
    if (!feePlanSessionId || !/^\d{4}-\d{2}$/.test(feePlanValidFrom) || !isValidPaymentAmountInput(feePlanAmount)) {
      setError(t('fees.invalid_session_fee'));
      return;
    }
    setFeePlanSaving(true);
    try {
      await api.fees.savePlan({
        session_id: Number(feePlanSessionId),
        monthly_amount: Number(feePlanAmount),
        valid_from: `${feePlanValidFrom}-01`,
      });
      setSuccess(t('fees.session_fee_saved'));
      fetchReferences();
    } catch (err) {
      setError(err.message || t('fees.request_failed'));
    } finally {
      setFeePlanSaving(false);
    }
  };

  // 1. Submit Payment Handler
  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setSuccess('');
    setError('');
    if (!isValidPaymentAmountInput(paymentAmount)) {
      setError(t('fees.invalid_payment_amount'));
      return;
    }
    if (!payerName.trim()) {
      setError(t('fees.payer_name_required'));
      return;
    }

    let normalizedPaymentDate = paymentDate;
    if (calendar === CALENDAR_TYPES.ETHIOPIAN) {
      normalizedPaymentDate = parseEthiopianDateInput(ethiopianPaymentDateInput);
      if (!normalizedPaymentDate) {
        setError(t('fees.invalid_ethiopian_payment_date') || 'Enter a valid Ethiopian date as YYYY-MM-DD');
        return;
      }
    } else if (calendar !== CALENDAR_TYPES.GREGORIAN) {
      setError(t('fees.calendar_payment_entry_unsupported') || 'Live payment entry requires Ethiopian or Gregorian calendar');
      return;
    }

    setSubmittingPayment(true);

    try {
      const request = {
        student_id: Number(selectedStudentId),
        amount: Number(paymentAmount),
        payment_method: paymentMethod,
        reference_number: referenceNumber,
        payment_date: normalizedPaymentDate,
        payer_name: payerName,
        payer_relationship: payerRelationship,
        billing_months: [billingMonth],
      };
      const signature = JSON.stringify(request);
      if (!paymentAttempt.current || paymentAttempt.current.signature !== signature) {
        paymentAttempt.current = { signature, key: createIdempotencyKey() };
      }
      const res = await api.fees.recordPayment({
        ...request,
        idempotency_key: paymentAttempt.current.key,
      });

      setSuccess(t('fees.payment_success', { receipt: res.data.receipt_number }));
      setJustRecordedReceipt(res.data);
      paymentAttempt.current = null;
      setSelectedStudentId('');
      setPaymentAmount('');
      setReferenceNumber('');
      setPayerName('');
      setPayerRelationship('');
    } catch (err) {
      setError(err.message || t('fees.request_failed'));
    } finally {
      setSubmittingPayment(false);
    }
  };

  // 2. Admin Reversal Handler
  const handleOpenReverse = (p) => {
    setReversalTarget(p);
    setReversalReason('');
    setReversalError('');
    setIsReverseModalOpen(true);
  };

  const handleConfirmReverse = async (e) => {
    e.preventDefault();
    setReversalError('');
    try {
      await api.fees.reversePayment(reversalTarget.id, reversalReason);
      setIsReverseModalOpen(false);
      setSuccess(t('fees.reversal_success', { receipt: reversalTarget.receipt_number }));
      loadPayments();
    } catch (err) {
      setReversalError(t('fees.request_failed'));
    }
  };

  // Credit Ledger Effect
  useEffect(() => {
    if (!selectedStudentId || !hasRole('admin')) {
      setCreditLedger({ balance: 0, entries: [] });
      setCreditLedgerError('');
      return;
    }
    let cancelled = false;
    setCreditLedgerLoading(true);
    setCreditLedgerError('');
    api.fees.getCreditLedger(selectedStudentId)
      .then((res) => { if (!cancelled) setCreditLedger(res.data); })
      .catch((err) => { if (!cancelled) setCreditLedgerError(err.message || 'Failed to load credit ledger'); })
      .finally(() => { if (!cancelled) setCreditLedgerLoading(false); });
    return () => { cancelled = true; };
  }, [selectedStudentId, hasRole, studentFeeRetry]);

  const handleSubmitCreditCorrection = async (event) => {
    event.preventDefault();
    if (!correctionModal) return;
    try {
      await api.fees.correctCredit({
        student_id: Number(selectedStudentId),
        credit_id: Number(correctionModal.credit_id),
        original_entry_id: Number(correctionModal.id),
        corrected_amount: Number(correctionAmount),
        reason: correctionReason.trim(),
        correction_request_key: createIdempotencyKey(),
      });
      setCorrectionModal(null);
      setCorrectionAmount('');
      setCorrectionReason('');
      setStudentFeeRetry((attempt) => attempt + 1);
    } catch (err) {
      setError(err.message || 'Failed to correct student credit');
    }
  };

  const handleSubmitCreditReversal = async (event) => {
    event.preventDefault();
    if (!reversalModal) return;
    try {
      await api.fees.reverseCredit({
        student_id: Number(selectedStudentId),
        credit_id: Number(reversalModal.credit_id),
        original_entry_id: Number(reversalModal.id),
        reason: reversalCreditReason.trim(),
        reversal_request_key: createIdempotencyKey(),
      });
      setReversalModal(null);
      setReversalCreditReason('');
      setStudentFeeRetry((attempt) => attempt + 1);
    } catch (err) {
      setError(err.message || 'Failed to reverse student credit');
    }
  };

  // 5. Free Student Handler
  const handleCreateFreeRequest = async (e) => {
    e.preventDefault();
    try {
      await api.fees.createFreeRequest({
        student_id: Number(freeStudentId),
        reason: freeReason,
        free_type: freeType,
        ...(freeEffectiveFrom ? { effective_from: freeEffectiveFrom } : {}),
        ...(freeEffectiveTo ? { effective_to: freeEffectiveTo } : {}),
      });
      setIsNewFreeModalOpen(false);
      setFreeReason('');
      setFreeEffectiveTo('');
      setSuccess(t('fees.free_request_success'));
      loadFreeRequests();
    } catch (err) {
      setError(t('fees.request_failed'));
    }
  };

  const handleDecideFreeRequest = async (requestId, decision) => {
    try {
      await api.fees.decideFreeRequest(requestId, decision);
      setSuccess(t('fees.decision_success', { decision: t(`fees.${decision}`) }));
      loadFreeRequests();
    } catch (err) {
      setError(t('fees.request_failed'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">{t('fees.title')}</h2>
        <p className="text-xs sm:text-sm text-gray-500">{t('fees.subtitle')}</p>
      </div>

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4 text-emerald-500" /></button>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')}><X className="w-4 h-4 text-red-500" /></button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-gray-200 pb-2 text-xs font-semibold">
        {hasRole('cashier', 'admin') && (
          <button
            onClick={() => setActiveTab('record')}
            className={`px-3.5 py-2 rounded-xl transition ${
              activeTab === 'record'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            {t('fees.record_payment')}
          </button>
        )}

        {hasRole('cashier', 'admin', 'parent') && (
          <button
            onClick={() => setActiveTab('receipts')}
            className={`px-3.5 py-2 rounded-xl transition ${
              activeTab === 'receipts'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            {t('fees.receipt_history')}
          </button>
        )}

        {hasRole('cashier', 'admin') && (
          <button
            onClick={() => setActiveTab('unpaid')}
            className={`px-3.5 py-2 rounded-xl transition ${
              activeTab === 'unpaid'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            {t('fees.unpaid_list')}
          </button>
        )}

        {hasRole('cashier', 'admin') && (
          <button
            onClick={() => setActiveTab('daily')}
            className={`px-3.5 py-2 rounded-xl transition ${
              activeTab === 'daily'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            {t('fees.daily_summary')}
          </button>
        )}

        {hasRole('admin', 'reception') && (
          <button
            onClick={() => setActiveTab('free')}
            className={`px-3.5 py-2 rounded-xl transition ${
              activeTab === 'free'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            {t('fees.free_students')}
          </button>
        )}

        {hasRole('admin') && (
          <button
            onClick={() => setActiveTab('plans')}
            className={`px-3.5 py-2 rounded-xl transition ${
              activeTab === 'plans'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            {t('fees.fee_plans')}
          </button>
        )}
      </div>

      {/* TAB 1: RECORD PAYMENT */}
      {activeTab === 'record' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-brand-700" />
              <span>{t('fees.record_fee_payment')}</span>
            </h3>

            <form onSubmit={handleRecordPayment} className="space-y-4">
              {referencesLoading && (
                <div role="status" className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-600">
                  {t('fees.references_loading')}
                </div>
              )}
              {referencesError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center justify-between gap-3">
                  <span>{referencesError}</span>
                  <button type="button" onClick={fetchReferences} className="underline font-semibold">
                    {t('fees.retry')}
                  </button>
                </div>
              )}
              {referencesLoaded && !referencesLoading && !referencesError && students.length === 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                  {t('fees.references_empty')}
                </div>
              )}
              {/* Select Student */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('fees.select_enrolled_student')} *
                </label>
                <input
                  type="search"
                  value={paymentStudentSearch}
                  onChange={(event) => {
                    setPaymentStudentPage(1);
                    setPaymentStudentSearch(event.target.value);
                  }}
                  placeholder={t('fees.student_search_placeholder')}
                  aria-label={t('fees.student_search_placeholder')}
                  className="w-full mb-2 px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                {paymentStudentsLoading && (
                  <p role="status" className="mb-2 text-xs text-gray-500">{t('fees.student_search_loading')}</p>
                )}
                {paymentStudentsError && (
                  <div role="alert" className="mb-2 text-xs text-red-700 flex items-center gap-2">
                    <span>{paymentStudentsError}</span>
                    <button
                      type="button"
                      onClick={() => setPaymentStudentRetry((attempt) => attempt + 1)}
                      className="underline font-semibold"
                    >
                      {t('fees.retry')}
                    </button>
                  </div>
                )}
                <select
                  required
                  value={selectedStudentId}
                  onChange={(event) => {
                    const studentId = event.target.value;
                    const student = paymentStudents.find((item) => String(item.id) === studentId) ||
                      (String(selectedStudent?.id) === studentId ? selectedStudent : null);
                    setSelectedStudentId(studentId);
                    setSelectedStudent(student);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                >
                  <option value="">{t('fees.choose_student')}</option>
                  {selectedStudent && !paymentStudents.some((item) => item.id === selectedStudent.id) && (
                    <option key={selectedStudent.id} value={selectedStudent.id}>
                      {selectedStudent.full_name} ({selectedStudent.registration_number})
                    </option>
                  )}
                  {paymentStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.registration_number}) - {s.level_code} ({s.session_name})
                    </option>
                  ))}
                </select>
                {!paymentStudentsLoading && !paymentStudentsError && paymentStudents.length === 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    {paymentStudentSearch.trim() ? t('fees.student_search_no_results') : t('fees.references_empty')}
                  </p>
                )}
                {paymentStudentTotalPages > 1 && (
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      disabled={paymentStudentPage <= 1 || paymentStudentsLoading}
                      onClick={() => setPaymentStudentPage((page) => page - 1)}
                      className="px-2 py-1 border rounded-lg disabled:opacity-50"
                    >
                      {t('fees.previous_page')}
                    </button>
                    <span>{t('fees.page_of', { page: paymentStudentPage, pages: paymentStudentTotalPages })}</span>
                    <button
                      type="button"
                      disabled={paymentStudentPage >= paymentStudentTotalPages || paymentStudentsLoading}
                      onClick={() => setPaymentStudentPage((page) => page + 1)}
                      className="px-2 py-1 border rounded-lg disabled:opacity-50"
                    >
                      {t('fees.next_page')}
                    </button>
                  </div>
                )}
              </div>

              {/* Status Banner for Student */}
              {studentFeeInfo && (
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold text-gray-900">
                    <span>
                      {studentFeeInfo.fee_status === 'unknown'
                        ? t('fees.fee_unknown_migration')
                        : t('fees.expected_fee_month', { amount: studentFeeInfo.base_monthly_amount })}
                    </span>
                    {studentFeeInfo.is_free_student && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px]">
                        {t('fees.free_student_badge')} (0 ETB)
                      </span>
                    )}
                    {studentFeeInfo.is_free_pending && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px]">
                        {t('fees.free_pending_badge')}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {t('fees.level')}: {studentFeeInfo.student.level_name} • {t('fees.session')}: {studentFeeInfo.student.session_name}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                    <span>
                      {t('fees.previously_paid')}:{' '}
                      {studentFeeInfo.previously_paid == null ? t('fees.fee_unknown_migration') : `${Number(studentFeeInfo.previously_paid).toFixed(2)} ETB`}
                    </span>
                    <span className="font-bold text-red-700">
                      {t('fees.outstanding_amount')}:{' '}
                      {studentFeeInfo.outstanding_amount == null ? t('fees.fee_unknown_migration') : `${Number(studentFeeInfo.outstanding_amount).toFixed(2)} ETB`}
                    </span>
                  </div>
                  {studentFeeInfo.available_credits?.length > 0 && (
                    <div className="space-y-2 border-t border-gray-200 pt-2">
                      <p className="font-semibold text-gray-800">Available student credits</p>
                      {studentFeeInfo.available_credits.map((credit) => (
                        <div key={credit.id} className="flex items-center justify-between gap-3">
                          <span>{Number(credit.remaining_amount).toFixed(2)} ETB remaining</span>
                          {hasRole('admin', 'cashier') && Number(studentFeeInfo.outstanding_amount) > 0 && (
                            <button
                              type="button"
                              onClick={() => handleApplyCredit(credit)}
                              disabled={applyingCreditId !== null || studentFeeLoading}
                              className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
                            >
                              {applyingCreditId === Number(credit.id) ? 'Applying…' : `Apply to ${billingMonth}`}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {studentFeeLoading && <p role="status" className="text-xs text-gray-500">{t('common.loading')}</p>}
              {studentFeeError && (
                <div role="alert" className="text-xs text-red-700 flex items-center gap-2">
                  <span>{studentFeeError}</span>
                  <button type="button" onClick={() => setStudentFeeRetry((attempt) => attempt + 1)} className="underline font-semibold">
                    {t('fees.retry')}
                  </button>
                </div>
              )}

              {/* Amount and Method */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('fees.amount')} *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="99999999.99"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder={t('fees.enter_amount')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('fees.payment_method')} *
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                  >
                    <option value="cash">{t('fees.cash')}</option>
                    <option value="e_birr">{t('fees.e_birr')}</option>
                    <option value="cbe">{t('fees.cbe')}</option>
                    <option value="other">{t('fees.other')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('fees.reference_number')}
                  </label>
                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder={t('fees.transaction_reference_placeholder')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('fees.payment_date')}
                  </label>
                  {calendar === CALENDAR_TYPES.ETHIOPIAN ? (
                    <input
                      type="text"
                      required
                      value={ethiopianPaymentDateInput}
                      onChange={(e) => setEthiopianPaymentDateInput(e.target.value)}
                      placeholder="YYYY-MM-DD (Ethiopian)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  ) : (
                    <input
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      disabled={calendar !== CALENDAR_TYPES.GREGORIAN}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-gray-100"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('fees.payer_name')} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder={t('fees.payer_name_placeholder')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('fees.payer_relationship')} *
                  </label>
                  <select
                    required
                    value={payerRelationship}
                    onChange={(e) => setPayerRelationship(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">{t('fees.payer_relationship_placeholder')}</option>
                    <option value="Student (Self)">Student (Self)</option>
                    <option value="Family">Family</option>
                  </select>
                </div>
              </div>

              {/* Monthly obligation */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">
                  {t('fees.months_to_cover')} *
                </label>
                <input
                  type="month"
                  required
                  value={billingMonth}
                  onChange={(event) => setBillingMonth(event.target.value)}
                  className="w-full sm:w-64 px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <p className="mt-1 text-[11px] text-gray-500">{t('fees.monthly_full_payment_note')}</p>
              </div>

              <div className="pt-3 border-t border-gray-100 flex justify-end">
                <button
                  type="submit"
                  disabled={submittingPayment || !selectedStudentId || !payerName.trim() || !payerRelationship || referencesLoading || Boolean(referencesError) || paymentStudentsLoading || Boolean(paymentStudentsError) || Boolean(studentFeeError) || studentFeeLoading || studentFeeInfo?.fee_status !== 'due' || !isValidPaymentAmountInput(paymentAmount) || Number(paymentAmount) !== Number(studentFeeInfo?.outstanding_amount)}
                  className="px-6 py-2.5 bg-brand-700 hover:bg-brand-800 text-white rounded-xl text-sm font-semibold shadow-sm transition disabled:opacity-50"
                >
                  {submittingPayment ? t('common.loading') : t('fees.save_issue_receipt')}
                </button>
              </div>
            </form>
          </div>

          {/* Quick Receipt Preview Panel */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
            <div>
              <h4 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-brand-700" />
                <span>{t('fees.last_issued_receipt')}</span>
              </h4>

              {justRecordedReceipt ? (
                <div className="p-4 bg-gray-50 rounded-xl border border-dashed border-gray-300 space-y-3 text-xs">
                  <div className="text-center pb-2 border-b border-gray-200">
                    <div className="font-bold text-sm text-brand-900">Kunuuzul-Jannaa-Markaz</div>
                    <div className="text-[11px] text-gray-500 font-mono font-bold">
                      {justRecordedReceipt.receipt_number}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-gray-500">{t('fees.student')}:</span>
                      <span className="font-semibold text-gray-900">{justRecordedReceipt.student_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">{t('fees.registration_no')}:</span>
                      <span className="font-mono text-gray-800">{justRecordedReceipt.registration_number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">{t('fees.session')}:</span>
                      <span>{justRecordedReceipt.session_name_snapshot || t('fees.historical_session_unavailable')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">{t('fees.months_to_cover')}:</span>
                      <span>{formatCoveredMonths(justRecordedReceipt.months)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">{t('fees.amount')}:</span>
                      <span className="font-bold text-emerald-800 text-sm">
                        {justRecordedReceipt.amount} ETB
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">{t('fees.payment_method')}:</span>
                      <span className="uppercase font-semibold">{justRecordedReceipt.payment_method}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">{t('fees.payment_date_label')}:</span>
                      <span>{formatDateWithPref(justRecordedReceipt.payment_date)}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setViewingReceipt(justRecordedReceipt)}
                    className="w-full mt-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-800 font-semibold rounded-lg text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t('fees.view_print_receipt')}</span>
                  </button>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-gray-400 italic">
                  {t('fees.receipt_preview_empty')}
                </div>
              )}
            </div>

            <div className="pt-4 text-[11px] text-gray-400 border-t border-gray-100">
              {t('fees.receipt_sequence_note')}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RECEIPTS & PAYMENT HISTORY */}
      {activeTab === 'receipts' && hasRole('cashier', 'admin', 'parent') && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                value={receiptSearch}
                onChange={(e) => {
                  setPaymentPage(1);
                  setReceiptSearch(e.target.value);
                }}
                placeholder={t('fees.receipt_search_placeholder')}
                className="w-full ps-9 pe-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <Search className="w-4 h-4 absolute start-3 top-2.5 text-gray-400" />
            </div>

            <div className="flex items-center gap-2 text-xs">
              <select
                value={methodFilter}
                onChange={(e) => {
                  setPaymentPage(1);
                  setMethodFilter(e.target.value);
                }}
                className="border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">{t('fees.all_methods')}</option>
                <option value="cash">{t('fees.cash')}</option>
                <option value="e_birr">{t('fees.e_birr')}</option>
                <option value="cbe">{t('fees.cbe')}</option>
              </select>

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setPaymentPage(1);
                  setDateFilter(e.target.value);
                }}
                className="border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-start">
                <thead className="bg-gray-50 text-gray-600 border-b border-gray-200 uppercase text-[11px] font-bold">
                  <tr>
                    <th className="px-4 py-3 text-start">{t('fees.receipt_number')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.student')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.amount')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.payment_method')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.payment_date')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.received_by')}</th>
                    <th className="px-4 py-3 text-start">{t('common.status')}</th>
                    <th className="px-4 py-3 text-end">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loadingPayments ? (
                    <tr>
                      <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                        {t('common.loading')}
                      </td>
                    </tr>
                  ) : paymentsError ? (
                    <tr>
                      <td colSpan="8" className="px-4 py-8 text-center text-red-700">
                        <div role="alert" className="space-y-2">
                          <p>{paymentsError}</p>
                          <button type="button" onClick={loadPayments} className="underline font-semibold">
                            {t('fees.retry_search')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : payments.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                        {t('common.no_data')}
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50/80">
                        <td className="px-4 py-3 font-mono font-bold text-brand-800 text-xs">
                          {p.receipt_number}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-gray-900">{p.student_name}</div>
                          <div className="text-[11px] text-gray-500">{p.registration_number}</div>
                        </td>
                        <td className="px-4 py-3 font-bold text-gray-900">
                          {parseFloat(p.amount).toFixed(2)} ETB
                        </td>
                        <td className="px-4 py-3 uppercase text-xs font-semibold text-gray-700">
                          {t(`fees.${p.payment_method}`)}
                          {p.reference_number && (
                            <div className="text-[10px] text-gray-400 font-mono">
                              {t('fees.receipt_reference')}: {p.reference_number}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-xs">
                          {formatDateWithPref(p.payment_date)}
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-xs">{p.received_by_name}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              p.is_reversed
                                ? 'bg-red-100 text-red-800'
                                : 'bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {p.is_reversed ? t('fees.reversed') : t('fees.valid')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-end">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => setViewingReceipt(p)}
                              className="p-1.5 text-gray-500 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition"
                              title={t('fees.print_receipt')}
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            {hasRole('admin') && !p.is_reversed && (
                              <button
                                onClick={() => handleOpenReverse(p)}
                                className="p-1.5 text-gray-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                                title={t('fees.reverse')}
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {!paymentsError && paymentTotalPages > 1 && (
              <div className="flex items-center justify-between gap-3 p-3 border-t border-gray-100 text-xs">
                <button
                  type="button"
                  disabled={paymentPage <= 1 || loadingPayments}
                  onClick={() => setPaymentPage((page) => page - 1)}
                  className="px-3 py-1.5 border rounded-lg disabled:opacity-50"
                >
                  {t('fees.previous_page')}
                </button>
                <span>{t('fees.page_of', { page: paymentPage, pages: paymentTotalPages })}</span>
                <button
                  type="button"
                  disabled={paymentPage >= paymentTotalPages || loadingPayments}
                  onClick={() => setPaymentPage((page) => page + 1)}
                  className="px-3 py-1.5 border rounded-lg disabled:opacity-50"
                >
                  {t('fees.next_page')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: UNPAID STUDENTS LIST */}
      {activeTab === 'unpaid' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  {t('fees.school_month')}
                </label>
                <input
                  type="month"
                  value={unpaidMonth}
                  onChange={(e) => setUnpaidMonth(e.target.value)}
                  className="border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  {t('fees.filter_level')}
                </label>
                <select
                  value={unpaidLevelId}
                  onChange={(e) => setUnpaidLevelId(e.target.value)}
                  className="border border-gray-200 rounded-xl px-3 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                >
                  <option value="">{t('fees.all_levels')}</option>
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>{l.code} - {l.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-end">
              <div className="text-[11px] text-amber-800 font-bold uppercase">{t('fees.total_outstanding')}</div>
              <div className="text-xl font-extrabold text-amber-900">
                {parseFloat(unpaidData.total_unpaid_amount || 0).toFixed(2)} ETB
              </div>
            </div>
            {Number(unpaidData.unknown_fee_count) > 0 && (
              <div role="status" className="text-xs text-amber-800">
                {t('fees.unknown_fee_count', { count: unpaidData.unknown_fee_count })}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-start">
                <thead className="bg-gray-50 text-gray-600 border-b border-gray-200 uppercase text-[11px] font-bold">
                  <tr>
                    <th className="px-4 py-3 text-start">{t('fees.student')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.level_session')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.guardian_contact')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.expected_fee')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.paid')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.balance_due')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.free_status_note')}</th>
                    <th className="px-4 py-3 text-end">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loadingUnpaid ? (
                    <tr>
                      <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                        {t('common.loading')}
                      </td>
                    </tr>
                  ) : unpaidError ? (
                    <tr>
                      <td colSpan="8" className="px-4 py-8 text-center text-red-700">
                        <div role="alert" className="space-y-2">
                          <p>{unpaidError}</p>
                          <button type="button" onClick={loadUnpaidList} className="underline font-semibold">
                            {t('fees.retry')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : unpaidData.students?.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                        {t('fees.no_unpaid_balances')}
                      </td>
                    </tr>
                  ) : (
                    unpaidData.students?.map((row) => (
                      <tr key={row.student_id} className="hover:bg-gray-50/80">
                        <td className="px-4 py-3 font-semibold text-gray-900">
                          {row.full_name}
                          <div className="text-[11px] text-gray-500 font-mono">{row.registration_number}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {row.level_code}
                          <div className="text-[11px] text-gray-500">{row.session_name}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-gray-900 font-medium">{row.guardian_name}</div>
                          <div className="text-[11px] text-gray-500 font-mono">{row.guardian_phone}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {row.expected_amount == null ? t('fees.fee_unknown_migration') : `${Number(row.expected_amount).toFixed(2)} ETB`}
                        </td>
                        <td className="px-4 py-3 text-gray-700">{row.amount_paid} ETB</td>
                        <td className="px-4 py-3 font-bold text-red-700">
                          {row.balance_due == null ? t('fees.fee_unknown_migration') : `${Number(row.balance_due).toFixed(2)} ETB`}
                        </td>
                        <td className="px-4 py-3">
                          {row.free_status === 'pending' ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                              {t('fees.pending_free_approval')}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-xs">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-end">
                          <button
                            onClick={() => {
                              setSelectedStudentId(String(row.student_id));
                              setActiveTab('record');
                            }}
                            className="px-2.5 py-1 bg-brand-50 hover:bg-brand-100 text-brand-800 rounded-lg text-xs font-semibold transition"
                          >
                            {t('fees.pay_now')}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DAILY CASHIER SUMMARY */}
      {activeTab === 'daily' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-brand-700" />
              <span className="font-bold text-sm text-gray-900">{t('fees.summary_date')}:</span>
              <input
                type="date"
                value={summaryDate}
                onChange={(e) => setSummaryDate(e.target.value)}
                className="border border-gray-300 rounded-xl px-3 py-1.5 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="text-xs text-gray-500">
              {t('fees.active_display_calendar')}: <strong>{formatDateWithPref(summaryDate)}</strong>
            </div>
          </div>

          {loadingSummary && <div role="status" className="p-4 text-sm text-gray-500">{t('common.loading')}</div>}
          {summaryError && (
            <div role="alert" className="p-4 text-sm text-red-700">
              {summaryError}{' '}
              <button type="button" onClick={loadDailySummary} className="underline font-semibold">{t('fees.retry')}</button>
            </div>
          )}
          {dailySummary && !loadingSummary && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold text-gray-500 uppercase">{t('fees.total_income')}</span>
                <h3 className="text-2xl font-bold text-gray-900 mt-1">
                  {parseFloat(dailySummary.total_amount).toFixed(2)} ETB
                </h3>
                <div className="mt-2 text-xs text-gray-500">
                  {t('fees.receipts_issued', { count: dailySummary.total_receipts })}
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold text-emerald-700 uppercase">{t('fees.cash')}</span>
                <h3 className="text-2xl font-bold text-emerald-800 mt-1">
                  {dailySummary.breakdown.cash.amount.toFixed(2)} ETB
                </h3>
                <div className="mt-2 text-xs text-gray-500">
                  {t('fees.receipts', { count: dailySummary.breakdown.cash.count })}
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold text-blue-700 uppercase">{t('fees.e_birr')}</span>
                <h3 className="text-2xl font-bold text-blue-800 mt-1">
                  {dailySummary.breakdown.e_birr.amount.toFixed(2)} ETB
                </h3>
                <div className="mt-2 text-xs text-gray-500">
                  {t('fees.receipts', { count: dailySummary.breakdown.e_birr.count })}
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold text-purple-700 uppercase">{t('fees.cbe')}</span>
                <h3 className="text-2xl font-bold text-purple-800 mt-1">
                  {dailySummary.breakdown.cbe.amount.toFixed(2)} ETB
                </h3>
                <div className="mt-2 text-xs text-gray-500">
                  {t('fees.receipts', { count: dailySummary.breakdown.cbe.count })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: FREE STUDENT APPROVALS WORKFLOW */}
      {activeTab === 'free' && (
        <div className="space-y-4">
            {referencesError && hasRole('reception') && (
              <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center justify-between gap-3">
                <span>{referencesError}</span>
                <button type="button" onClick={fetchReferences} className="underline font-semibold">{t('fees.retry')}</button>
              </div>
            )}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-gray-500">
              {t('fees.free_request_rule')}
            </p>
            {hasRole('reception') && (
              <button
                onClick={() => setIsNewFreeModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-xl text-xs font-semibold shadow-sm transition"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t('fees.request_free')}</span>
              </button>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-start">
                <thead className="bg-gray-50 text-gray-600 border-b border-gray-200 uppercase text-[11px] font-bold">
                  <tr>
                    <th className="px-4 py-3 text-start">{t('fees.student')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.written_reason')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.requested_by')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.status')}</th>
                    <th className="px-4 py-3 text-start">{t('fees.approved_by')}</th>
                    <th className="px-4 py-3 text-end">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loadingFreeRequests ? (
                    <tr><td colSpan="6" className="px-4 py-8 text-center text-gray-500">{t('common.loading')}</td></tr>
                  ) : freeRequestsError ? (
                    <tr>
                      <td colSpan="6" className="px-4 py-8 text-center text-red-700">
                        <div role="alert" className="space-y-2">
                          <p>{freeRequestsError}</p>
                          <button type="button" onClick={loadFreeRequests} className="underline font-semibold">{t('fees.retry')}</button>
                        </div>
                      </td>
                    </tr>
                  ) : freeRequests.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-4 py-8 text-center text-gray-500">
                        {t('fees.no_free_requests')}
                      </td>
                    </tr>
                  ) : (
                    freeRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-gray-50/80">
                        <td className="px-4 py-3 font-semibold text-gray-900">
                          {req.student_name}
                          <div className="text-[11px] text-gray-500 font-mono">{req.registration_number}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-700 max-w-xs">
                          <div>{req.reason}</div>
                          <div className="text-[11px] text-gray-500 mt-0.5">
                            {req.free_type ? t(`fees.${req.free_type}`) : '-'} · {req.effective_from || '?'} → {req.effective_to || '∞'}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-xs">{req.requested_by_name}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              req.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : req.status === 'rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {req.status === 'approved'
                              ? t('fees.approved')
                              : req.status === 'rejected'
                                ? t('fees.rejected')
                                : t('fees.pending_free_approval')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-xs">
                          {req.approved_by_name || '-'}
                        </td>
                        <td className="px-4 py-3 text-end">
                          {hasRole('admin') && req.status === 'pending' && (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => handleDecideFreeRequest(req.id, 'approved')}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                              >
                                {t('fees.approve')}
                              </button>
                              <button
                                onClick={() => handleDecideFreeRequest(req.id, 'rejected')}
                                className="px-2.5 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs font-semibold"
                              >
                                {t('fees.reject')}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: FEE PLANS */}
      {activeTab === 'plans' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 font-bold text-sm text-gray-900">
            {t('fees.official_fee_plans')}
          </div>
          {referencesLoading && <div role="status" className="p-4 text-sm text-gray-500">{t('common.loading')}</div>}
          {referencesError && (
            <div role="alert" className="p-4 text-sm text-red-700 flex items-center justify-between gap-3">
              <span>{referencesError}</span>
              <button type="button" onClick={fetchReferences} className="underline font-semibold">{t('fees.retry')}</button>
            </div>
          )}
          {feePlans.some((plan) => plan.migration_required) && (
            <div role="alert" className="m-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
              {t('fees.session_fee_migration_required')}
            </div>
          )}
          {hasRole('admin') && !feePlans.some((plan) => plan.migration_required) && (
            <form onSubmit={handleSaveFeePlan} className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 border-b border-gray-100">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">{t('fees.session')}</label>
                <select value={feePlanSessionId} onChange={(e) => setFeePlanSessionId(e.target.value)} required className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="">{t('fees.choose_session')}</option>
                  {sessions.map((session) => (
                    <option key={session.id} value={session.id}>{session.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">{t('fees.fixed_session_fee')} *</label>
                <input type="number" min="0.01" max="99999999.99" step="0.01" required value={feePlanAmount} onChange={(e) => setFeePlanAmount(e.target.value)} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">{t('fees.valid_from')}</label>
                <input type="month" required value={feePlanValidFrom} onChange={(e) => setFeePlanValidFrom(e.target.value)} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div className="flex items-end">
                <button type="submit" disabled={savingFeePlan} className="w-full px-4 py-2 bg-brand-700 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {savingFeePlan ? t('common.loading') : t('fees.save_fee_plan')}
                </button>
              </div>
            </form>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-start">
              <thead className="bg-gray-50 text-gray-600 border-b border-gray-200 uppercase text-[11px] font-bold">
                <tr>
                  <th className="px-4 py-3 text-start">{t('fees.session_column')}</th>
                  <th className="px-4 py-3 text-start">{t('fees.fixed_session_fee')}</th>
                  <th className="px-4 py-3 text-start">{t('fees.affected_students')}</th>
                  <th className="px-4 py-3 text-start">{t('fees.valid_from')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {referencesLoaded && !referencesError && feePlans.length === 0 ? (
                  <tr><td colSpan="4" className="px-4 py-8 text-center text-gray-500">{t('fees.fee_plans_empty')}</td></tr>
                ) : feePlans.map((fp) => (
                  <tr key={fp.session_id} className="hover:bg-gray-50/80">
                    <td className="px-4 py-3 font-bold text-gray-900">{fp.session_name}</td>
                    <td className="px-4 py-3 font-bold text-emerald-800">
                      {fp.monthly_amount === null ? t('fees.fee_not_configured') : `${Number(fp.monthly_amount).toFixed(2)} ETB`}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{Number(fp.affected_students || 0)}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {fp.valid_from ? formatDateWithPref(fp.valid_from) : t('fees.fee_not_configured')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: Printable Receipt View */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <span className="font-bold text-sm text-gray-500 uppercase tracking-wider">
              {t('fees.official_payment_receipt')}
              </span>
              <button onClick={() => setViewingReceipt(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-4 p-5 bg-gray-50/50 border border-gray-200 rounded-xl space-y-4 text-xs font-sans">
              <div className="text-center pb-3 border-b border-gray-200">
                <h3 className="text-base font-bold text-brand-900">Kunuuzul-Jannaa-Markaz</h3>
                <p className="text-[11px] text-gray-500">{t('fees.school_subtitle')}</p>
                <div className="mt-2 font-mono font-bold text-sm text-brand-800">
                  {viewingReceipt.receipt_number}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">{t('fees.student_name')}:</span>
                  <span className="font-bold text-gray-900">{viewingReceipt.student_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">{t('fees.registration_no')}:</span>
                  <span className="font-mono">{viewingReceipt.registration_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">{t('fees.level')}:</span>
                  <span>{viewingReceipt.level_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">{t('fees.session')}:</span>
                  <span>{viewingReceipt.session_name_snapshot || t('fees.historical_session_unavailable')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">{t('fees.months_to_cover')}:</span>
                  <span>{formatCoveredMonths(viewingReceipt.months)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">{t('fees.payment_date_label')}:</span>
                  <span>{formatDateWithPref(viewingReceipt.payment_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">{t('fees.payment_method_label')}:</span>
                  <span className="uppercase font-semibold">{t(`fees.${viewingReceipt.payment_method}`)}</span>
                </div>
                {viewingReceipt.reference_number && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('fees.reference_txn_id')}:</span>
                    <span className="font-mono">{viewingReceipt.reference_number}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-gray-200 text-sm">
                  <span className="font-bold text-gray-800">{t('fees.total_amount')}:</span>
                  <span className="font-extrabold text-emerald-800">
                    {parseFloat(viewingReceipt.amount).toFixed(2)} ETB
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-gray-400">
                  <span>{t('fees.received_by_label')}:</span>
                  <span>{viewingReceipt.received_by_name || user?.full_name}</span>
                </div>
              </div>

              {viewingReceipt.is_reversed && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-800 text-[11px] font-semibold text-center">
                  {t('fees.void_reversed', { reason: viewingReceipt.reversal_reason })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50"
              >
                {t('common.close')}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-xl text-xs font-semibold shadow-sm"
              >
                <Printer className="w-4 h-4" />
                <span>{t('fees.print_receipt')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Reversal Reason (Admin only) */}
      {isReverseModalOpen && reversalTarget && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900">{t('fees.reverse')}</h3>
            <form onSubmit={handleConfirmReverse} className="space-y-4 mt-4">
              <p className="text-xs text-gray-500">
                {t('fees.reversal_confirmation', {
                  receipt: reversalTarget.receipt_number,
                  student: reversalTarget.student_name,
                })}
              </p>

              {reversalError && (
                <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
                  {reversalError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('fees.reversal_reason')} *
                </label>
                <textarea
                  required
                  rows={3}
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  placeholder={t('fees.reversal_placeholder')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsReverseModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-xs"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-semibold shadow-sm"
                >
                  {t('fees.confirm_reversal')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Request Free Student Status */}
      {isNewFreeModalOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">{t('fees.request_free')}</h3>
              <button onClick={() => setIsNewFreeModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateFreeRequest} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('fees.select_student')} *
                </label>
                <select
                  required
                  value={freeStudentId}
                  onChange={(e) => setFreeStudentId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                >
                  <option value="">{t('fees.choose_student')}</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.registration_number})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('fees.written_reason')} *
                </label>
                <textarea
                  required
                  rows={3}
                  value={freeReason}
                  onChange={(e) => setFreeReason(e.target.value)}
                  placeholder={t('fees.free_request_context_placeholder')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('fees.free_type')} *
                  </label>
                  <select
                    required
                    value={freeType}
                    onChange={(e) => setFreeType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="" disabled>{t('fees.choose_free_type')}</option>
                    <option value="waived">{t('fees.waived')}</option>
                    <option value="completely_free">{t('fees.completely_free')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('fees.effective_from')} *
                  </label>
                  <input
                    type="date"
                    required
                    value={freeEffectiveFrom}
                    onChange={(e) => setFreeEffectiveFrom(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('fees.effective_to')}
                  </label>
                  <input
                    type="date"
                    value={freeEffectiveTo}
                    min={freeEffectiveFrom || undefined}
                    onChange={(e) => setFreeEffectiveTo(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsNewFreeModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-xl text-xs font-semibold shadow-sm"
                >
                  {t('fees.submit_request')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {hasRole('admin') && correctionModal && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900">{t('fees.correct_credit')}</h3>
            <form onSubmit={handleSubmitCreditCorrection} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">{t('fees.original_entry')}: #{correctionModal.id}</label>
                <p className="text-xs text-gray-500">{t('fees.original_amount')}: {Number(correctionModal.amount).toFixed(2)} ETB</p>
              </div>
              <input required type="number" min="0.01" step="0.01" value={correctionAmount} onChange={(e) => setCorrectionAmount(e.target.value)} placeholder={t('fees.corrected_amount')} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs" />
              <textarea required rows={3} value={correctionReason} onChange={(e) => setCorrectionReason(e.target.value)} placeholder={t('fees.correction_reason')} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs" />
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setCorrectionModal(null)} className="px-4 py-2 border rounded-xl text-xs">{t('common.cancel')}</button><button type="submit" className="px-4 py-2 bg-amber-700 text-white rounded-xl text-xs">{t('fees.confirm_correction')}</button></div>
            </form>
          </div>
        </div>
      )}

      {hasRole('admin') && reversalModal && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900">{t('fees.reverse_credit')}</h3>
            <form onSubmit={handleSubmitCreditReversal} className="space-y-4 mt-4">
              <p className="text-xs text-gray-500">{t('fees.original_entry')}: #{reversalModal.id} • {Number(reversalModal.amount).toFixed(2)} ETB</p>
              <textarea required rows={3} value={reversalCreditReason} onChange={(e) => setReversalCreditReason(e.target.value)} placeholder={t('fees.reversal_placeholder')} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs" />
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setReversalModal(null)} className="px-4 py-2 border rounded-xl text-xs">{t('common.cancel')}</button><button type="submit" className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs">{t('fees.confirm_credit_reversal')}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
