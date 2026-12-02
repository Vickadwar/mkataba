"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileText,
  Building2,
  Banknote,
  Calendar,
  ShieldCheck,
  Check,
  Sparkles,
  UploadCloud,
  ArrowRight,
  Scale,
  Users2,
  AlertCircle,
  HelpCircle,
  Clock,
  Layers,
  FileCheck2,
  BookOpen,
  RotateCcw,
} from "lucide-react";
import {
  MOCK_CONTRACT_TYPES,
  MOCK_COMPANIES,
} from "@/lib/mock-data";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { ModernDatePicker } from "@/components/ui/modern-date-picker";
import { contractUrl } from "@/lib/clean-urls";
import { ContractWysiwygEditor } from "@/components/ui/contract-wysiwyg-editor";
import { cn } from "@/lib/utils";

const BROAD_CONTRACT_TYPE_OPTIONS: SelectOption[] = [
  { value: "Master Services Agreement (MSA)", label: "Master Services Agreement (MSA)" },
  { value: "Statement of Work (SOW) & Technical Consultancy", label: "Statement of Work (SOW) & Technical Consultancy" },
  { value: "Software Licensing, SaaS & Cloud Subscription", label: "Software Licensing, SaaS & Cloud Subscription" },
  { value: "Domain Name, DNS & SSL Certificate Registration", label: "Domain Name, DNS & SSL Certificate Registration" },
  { value: "Web Hosting, Cloud Server & Data Center Infrastructure", label: "Web Hosting, Cloud Server & Data Center Infrastructure" },
  { value: "Mutual & Unilateral Non-Disclosure Agreement (NDA)", label: "Mutual & Unilateral Non-Disclosure Agreement (NDA)" },
  { value: "Service Level & Maintenance Agreement (SLA)", label: "Service Level & Maintenance Agreement (SLA)" },
  { value: "Hardware Supply, Procurement & Equipment Lease", label: "Hardware Supply, Procurement & Equipment Lease" },
  { value: "Telecommunications, Dark Fiber & Interconnect", label: "Telecommunications, Dark Fiber & Interconnect" },
  { value: "Commercial Real Estate Lease & Tenancy", label: "Commercial Real Estate Lease & Tenancy" },
  { value: "Joint Venture, Consortium & Strategic Partnership", label: "Joint Venture, Consortium & Strategic Partnership" },
  { value: "Banking, Credit Facility & Escrow Agreement", label: "Banking, Credit Facility & Escrow Agreement" },
  { value: "Data Processing & Privacy Addendum (DPA / GDPR)", label: "Data Processing & Privacy Addendum (DPA / GDPR)" },
  { value: "Distribution, Reseller & Agency Agreement", label: "Distribution, Reseller & Agency Agreement" },
  { value: "Construction, EPC & Civil Engineering Works", label: "Construction, EPC & Civil Engineering Works" },
  { value: "Employment, Executive Retainer & Independent Contractor", label: "Employment, Executive Retainer & Independent Contractor" },
  { value: "Intellectual Property Assignment & Trademark License", label: "Intellectual Property Assignment & Trademark License" },
];

const GOVERNING_LAW_OPTIONS: SelectOption[] = [
  { value: "Republic of Kenya - High Court Commercial & Tax Division (Nairobi)", label: "Republic of Kenya — High Court Commercial & Tax Division (Nairobi)" },
  { value: "Republic of Kenya - Nairobi Centre for International Arbitration (NCIA)", label: "Republic of Kenya — Nairobi Centre for International Arbitration (NCIA)" },
  { value: "Republic of Uganda - High Court Commercial Division (Kampala)", label: "Republic of Uganda — High Court Commercial Division (Kampala)" },
  { value: "Republic of Rwanda - Kigali International Arbitration Centre (KIAC)", label: "Republic of Rwanda — Kigali International Arbitration Centre (KIAC)" },
  { value: "United Republic of Tanzania - High Court Commercial Division (Dar es Salaam)", label: "United Republic of Tanzania — High Court Commercial Division (Dar es Salaam)" },
  { value: "East African Court of Justice (EACJ - Arusha Regional Jurisdiction)", label: "East African Court of Justice (EACJ — Arusha Regional Jurisdiction)" },
  { value: "England & Wales - London Court of International Arbitration (LCIA)", label: "England & Wales — London Court of International Arbitration (LCIA)" },
  { value: "England & Wales - High Court of Justice (Commercial Court, London)", label: "England & Wales — High Court of Justice (Commercial Court, London)" },
  { value: "State of New York, USA - Federal & State Commercial Courts (SDNY)", label: "State of New York, USA — Federal & State Commercial Courts (SDNY)" },
  { value: "State of Delaware, USA - Court of Chancery", label: "State of Delaware, USA — Court of Chancery" },
  { value: "European Union - International Chamber of Commerce (ICC Paris)", label: "European Union — International Chamber of Commerce (ICC Paris)" },
  { value: "United Arab Emirates - DIFC / Dubai International Arbitration Centre (DIAC)", label: "United Arab Emirates — DIFC / Dubai International Arbitration Centre (DIAC)" },
  { value: "Republic of Singapore - Singapore International Arbitration Centre (SIAC)", label: "Republic of Singapore — Singapore International Arbitration Centre (SIAC)" },
  { value: "Republic of South Africa - Arbitration Foundation of Southern Africa (AFSA)", label: "Republic of South Africa — Arbitration Foundation of Southern Africa (AFSA)" },
  { value: "OHADA Uniform Commercial Law - Common Court of Justice and Arbitration", label: "OHADA Uniform Commercial Law — Common Court of Justice & Arbitration" },
];

const DEPARTMENT_SELECT_OPTIONS: SelectOption[] = [
  { value: "ICT & Cloud Infrastructure", label: "ICT & Cloud Infrastructure" },
  { value: "Procurement & Strategic Sourcing", label: "Procurement & Strategic Sourcing" },
  { value: "Legal & General Counsel", label: "Legal & General Counsel" },
  { value: "Finance & Treasury", label: "Finance & Treasury" },
  { value: "Human Resources", label: "Human Resources" },
  { value: "Commercial Operations & Sales", label: "Commercial Operations & Sales" },
  { value: "Executive Leadership", label: "Executive Leadership" },
];

const ASSIGNED_OWNER_OPTIONS: SelectOption[] = [
  { value: "Amina Al-Mansoor", label: "Amina Al-Mansoor (Group General Counsel)" },
  { value: "David Mukasa", label: "David Mukasa (Head of Department / Procurement VP)" },
  { value: "Clara Vance", label: "Clara Vance (Chief Financial Officer)" },
];

const COUNTERPARTY_OPTIONS: SelectOption[] = MOCK_COMPANIES.map((c) => ({
  value: c.id,
  label: `${c.name} — ${c.legalName} (${c.country})`,
}));

const CURRENCY_OPTIONS: SelectOption[] = [
  { value: "KES", label: "KES — Kenyan Shilling" },
  { value: "USD", label: "USD — US Dollar" },
  { value: "UGX", label: "UGX — Ugandan Shilling" },
  { value: "RWF", label: "RWF — Rwandan Franc" },
  { value: "TZS", label: "TZS — Tanzanian Shilling" },
  { value: "EUR", label: "EUR — Euro" },
  { value: "GBP", label: "GBP — British Pound" },
];

const PAYMENT_TERMS_OPTIONS: SelectOption[] = [
  { value: "net_30", label: "Net 30 Days" },
  { value: "net_60", label: "Net 60 Days" },
  { value: "milestone_based", label: "Milestone Installments" },
  { value: "upfront_100", label: "100% Upfront Retainer" },
];

const STEPS = [
  { id: 1, title: "Agreement Identity", icon: FileText, desc: "Reference & category" },
  { id: 2, title: "Counterparty & Entity", icon: Building2, desc: "Legal entities & signatory" },
  { id: 3, title: "Commercial Terms", icon: Banknote, desc: "Financials, dates & renewal" },
  { id: 4, title: "Clauses & Template", icon: Scale, desc: "Word editor & uploads" },
  { id: 5, title: "Review & Publish", icon: ShieldCheck, desc: "Pre-flight AI review" },
];

const PROTECTIVE_CLAUSE_DEFINITIONS = [
  {
    field: "includeIndemnity" as const,
    markerId: "clause-indemnity",
    title: "Bilateral Indemnification Safe Harbor",
    shortDesc:
      "Mutual indemnification capped at 12 months fees paid with IP infringement carve-out.",
    whyNeeded:
      "Why you need this: If a vendor's deliverable infringes a third party's patent/copyright or causes a lawsuit, this clause legally obligates the vendor to defend and pay for the claim while capping routine exposure to 12 months of fees.",
    htmlBlock: `<div data-clause="clause-indemnity"><h3><strong>INDEMNIFICATION &amp; BILATERAL SAFE HARBOR</strong></h3><p>Each Party shall defend, indemnify, and hold harmless the other Party against third-party claims arising from intellectual property infringement, gross negligence, or breach of confidentiality. Aggregate commercial liability is capped at 100% of fees paid in the preceding twelve (12) months.</p></div>`,
  },
  {
    field: "includeIPAssignment" as const,
    markerId: "clause-ip",
    title: "Intellectual Property Work for Hire",
    shortDesc:
      "All created deliverables and derivative artifacts remain exclusive corporate property.",
    whyNeeded:
      "Why you need this: Without a 'Work Made for Hire' & IP Assignment clause, a consultant or software vendor legally retains copyright over custom code, designs, or reports even after you pay their invoice.",
    htmlBlock: `<div data-clause="clause-ip"><h3><strong>INTELLECTUAL PROPERTY &amp; WORK FOR HIRE OWNERSHIP</strong></h3><p>All custom deliverables, source code, designs, and technical artifacts created for the Company under this Agreement shall constitute "Work Made for Hire" and vest exclusively in the Company upon creation.</p></div>`,
  },
  {
    field: "includeDPA" as const,
    markerId: "clause-dpa",
    title: "Data Protection Addendum (KDPA / GDPR / DPA)",
    shortDesc:
      "Standard Contractual Clauses (SCCs) for personal & corporate data processing.",
    whyNeeded:
      "Why you need this: Mandatory under the Kenya Data Protection Act (KDPA) and GDPR whenever an external vendor accesses customer, employee, or corporate data. Enforces encryption and 24-hour breach notification.",
    htmlBlock: `<div data-clause="clause-dpa"><h3><strong>DATA PROTECTION &amp; PRIVACY ADDENDUM (DPA / GDPR)</strong></h3><p>Counterparty shall process personal and confidential data strictly in accordance with statutory Data Protection laws, maintaining end-to-end encryption and notifying the Company within twenty-four (24) hours of any data breach.</p></div>`,
  },
  {
    field: "includeAuditRights" as const,
    markerId: "clause-audit",
    title: "Enterprise Security Audit Rights",
    shortDesc:
      "Right to conduct annual SOC-2 and ISO-27001 third-party compliance verification.",
    whyNeeded:
      "Why you need this: Gives your ICT, Legal, and Internal Audit teams the enforceable legal right to inspect the vendor's security controls, SOC-2 / ISO-27001 certificates, and billing records annually.",
    htmlBlock: `<div data-clause="clause-audit"><h3><strong>ENTERPRISE SECURITY &amp; COMPLIANCE AUDIT RIGHTS</strong></h3><p>The Company reserves the right, upon reasonable written notice, to conduct annual security and financial compliance audits or inspect Counterparty's ISO-27001 and SOC-2 Type II certifications.</p></div>`,
  },
];

const EMPTY_CONTRACT_FORM = {
  title: "",
  contractNumber: "",
  contractTypeId: "",
  templateId: "",
  workflowId: "WF-CORP-5STAGE",
  department: "",
  subsidiaryId: "",
  assignedOwner: "",
  priority: "normal",

  // Counterparty (Starts empty — must be selected by user)
  counterpartyId: "",
  signatoryName: "",
  signatoryEmail: "",
  governingLaw: "",

  // Commercial (Starts empty — currency auto-sets from selected Entity/Subsidiary)
  value: "",
  currency: "",
  paymentTerms: "",
  effectiveDate: "",
  expirationDate: "",
  autoRenew: true,
  renewalNoticeDays: "60",
  liabilityCap: "12_months_fees",

  // Clauses, Content & Attachments
  includeIndemnity: true,
  includeIPAssignment: true,
  includeDPA: true,
  includeAuditRights: true,
  uploadedFileName: "",
  isExecutedUpload: false,
  content: "",
};

export default function NewContractPage() {
  const router = useRouter();
  const [initiationMode, setInitiationMode] = React.useState<
    "header" | "upload_draft" | "executed"
  >("header");
  const [activeStep, setActiveStep] = React.useState(1);
  const [submitting, setSubmitting] = React.useState(false);
  const [savedDraft, setSavedDraft] = React.useState(false);
  const [parsingFile, setParsingFile] = React.useState(false);
  const [parseFeedback, setParseFeedback] = React.useState<string | null>(null);
  const [uploadedDocMeta, setUploadedDocMeta] = React.useState<any>(null);
  const [selectedRawFile, setSelectedRawFile] = React.useState<File | null>(null);

  const [dbContractTypes, setDbContractTypes] = React.useState<{ id: string; name: string; code: string }[]>([]);
  const [dbCounterparties, setDbCounterparties] = React.useState<
    {
      id: string;
      name: string;
      legalName: string;
      currencyCode?: string;
      email?: string;
      signatories?: { id: string; name: string; title: string; email: string }[];
    }[]
  >([]);
  const [dbDepartments, setDbDepartments] = React.useState<
    {
      id: string;
      name: string;
      code: string;
      shortPrefix?: string;
      namingSeriesPrefix: string;
      nextContractNumber: string;
      subsidiaryId?: string;
      currency?: string;
    }[]
  >([]);
  const [dbSubsidiaries, setDbSubsidiaries] = React.useState<
    { id: string; name: string; currency: string; country: string }[]
  >([]);
  const [dbUsers, setDbUsers] = React.useState<
    { id: string; name: string; jobTitle: string; email: string }[]
  >([]);
  const [dbTemplates, setDbTemplates] = React.useState<
    { id: string; name: string; contractType: string; description: string; version: string; contentHtml: string }[]
  >([]);
  const [dbWorkflows, setDbWorkflows] = React.useState<
    { id: string; name: string; description: string; steps: { order: number; title: string; role: string; slaHours: number }[] }[]
  >([
    {
      id: "WF-CORP-5STAGE",
      name: "Standard 5-Stage HQ Officer → HOD → Legal → Signatures → HOD Adoption",
      description: "Officer Initiation -> HOD Review -> Legal Counsel -> Multi-Party E-Signatures -> HOD Final Adoption",
      steps: [
        { order: 1, title: "Officer Initiation & Upload", role: "Initiating Officer (HQ / Dept)", slaHours: 12 },
        { order: 2, title: "HOD Review & Approval", role: "Head of Department (HOD)", slaHours: 24 },
        { order: 3, title: "Legal Counsel Verification", role: "Company Legal Counsel", slaHours: 24 },
        { order: 4, title: "Multi-Party E-Signatures", role: "Internal + Counterparty + Director", slaHours: 48 },
        { order: 5, title: "HOD Final Adoption", role: "Head of Department (HOD)", slaHours: 12 },
      ],
    },
  ]);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [formData, setFormData] = React.useState(EMPTY_CONTRACT_FORM);
  const hasRestoredDraftRef = React.useRef(false);

  // Restore any in-progress form values from sessionStorage on mount so values are NEVER lost
  React.useEffect(() => {
    try {
      const savedDraftJson = sessionStorage.getItem("mkataba_new_contract_form_draft");
      if (savedDraftJson) {
        const parsed = JSON.parse(savedDraftJson);
        if (parsed && typeof parsed === "object") {
          setFormData((prev) => ({ ...prev, ...parsed }));
        }
      }
      const savedStep = sessionStorage.getItem("mkataba_new_contract_step");
      if (savedStep && !isNaN(Number(savedStep))) {
        setActiveStep(Math.min(5, Math.max(1, Number(savedStep))));
      }
    } catch {
      // Ignore
    }
    hasRestoredDraftRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const m = params.get("mode");
    if (m === "executed") {
      setInitiationMode("executed");
      setFormData((prev) => ({ ...prev, isExecutedUpload: true }));
    } else if (m === "upload_draft") {
      setInitiationMode("upload_draft");
      setFormData((prev) => ({ ...prev, isExecutedUpload: false }));
    }
  }, []);

  // Persist form state on every change so moving back/forward or navigating never loses data
  React.useEffect(() => {
    if (!hasRestoredDraftRef.current) return;
    try {
      sessionStorage.setItem("mkataba_new_contract_form_draft", JSON.stringify(formData));
      sessionStorage.setItem("mkataba_new_contract_step", String(activeStep));
    } catch {
      // Ignore
    }
  }, [formData, activeStep]);

  React.useEffect(() => {
    // 1. Fetch Counterparties (with registered signatories) & Contract Types
    fetch("/api/v1/contracts")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success) {
          if (Array.isArray(json.contractTypes) && json.contractTypes.length > 0) {
            setDbContractTypes(json.contractTypes);
          }
          if (Array.isArray(json.counterparties) && json.counterparties.length > 0) {
            setDbCounterparties(json.counterparties);
          }
        }
      })
      .catch(() => { });

    // 2. Fetch Real DB Departments (with Naming Series & Next Sequence), Subsidiaries (with Currency), & Users
    fetch("/api/v1/organization")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success) {
          if (Array.isArray(json.departments)) {
            setDbDepartments(json.departments);
          }
          if (Array.isArray(json.subsidiaries)) {
            setDbSubsidiaries(json.subsidiaries);
          }
          if (Array.isArray(json.users)) {
            setDbUsers(json.users);
          }
        }
      })
      .catch(() => { });

    // 3. Fetch Workflows
    fetch("/api/v1/workflows")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setDbWorkflows(json.data);
        }
      })
      .catch(() => { });

    // 4. Fetch Contract Templates Assigned to Contract Types
    fetch("/api/v1/templates")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setDbTemplates(json.data);
        }
      })
      .catch(() => { });
  }, []);

  const interpolateTemplateHtml = React.useCallback(
    (rawHtml: string, overrides?: Partial<typeof EMPTY_CONTRACT_FORM>) => {
      const state = { ...formData, ...(overrides || {}) };
      const party = dbCounterparties.find((c) => c.id === state.counterpartyId);
      const sub = dbSubsidiaries.find((s) => s.id === state.subsidiaryId) || dbSubsidiaries[0];
      const payLabel =
        PAYMENT_TERMS_OPTIONS.find((p) => p.value === state.paymentTerms)?.label ||
        "Net 30 Days";
      const valFormatted = state.value
        ? `${state.currency || sub?.currency || "KES"} ${Number(state.value).toLocaleString()}`
        : "{{CONTRACT_VALUE}}";

      let out = rawHtml
        .replace(/\{\{CONTRACT_NUMBER\}\}/g, state.contractNumber || "MKT-2026-001")
        .replace(/\{\{COUNTERPARTY_NAME\}\}/g, party?.name || "{{COUNTERPARTY_NAME}}")
        .replace(/\{\{COMPANY_NAME\}\}/g, sub?.name || "Mkataba Pan-African Holdings Ltd")
        .replace(/\{\{EFFECTIVE_DATE\}\}/g, state.effectiveDate || "{{EFFECTIVE_DATE}}")
        .replace(/\{\{EXPIRATION_DATE\}\}/g, state.expirationDate || "{{EXPIRATION_DATE}}")
        .replace(/\{\{CONTRACT_VALUE\}\}/g, valFormatted)
        .replace(/\{\{GOVERNING_LAW\}\}/g, state.governingLaw || "Republic of Kenya")
        .replace(/\{\{PAYMENT_TERMS\}\}/g, payLabel);

      // Append enabled protective clauses if not already present
      for (const def of PROTECTIVE_CLAUSE_DEFINITIONS) {
        if (state[def.field] && !out.includes(def.markerId)) {
          out += `\n${def.htmlBlock}`;
        }
      }
      return out;
    },
    [formData, dbCounterparties, dbSubsidiaries]
  );

  const dynamicWorkflowOptions: SelectOption[] = React.useMemo(() => {
    return dbWorkflows.map((wf) => ({
      value: wf.id,
      label: `${wf.name} (${wf.steps?.length || 5} Stages)`,
    }));
  }, [dbWorkflows]);

  const dynamicTypeOptions: SelectOption[] = React.useMemo(() => {
    const map = new Map<string, SelectOption>();
    for (const opt of BROAD_CONTRACT_TYPE_OPTIONS) {
      map.set(opt.label.toLowerCase(), opt);
    }
    for (const dbT of dbContractTypes) {
      if (!map.has(dbT.name.toLowerCase())) {
        map.set(dbT.name.toLowerCase(), {
          value: dbT.name,
          label: `${dbT.name} (${dbT.code})`,
        });
      }
    }
    return Array.from(map.values());
  }, [dbContractTypes]);

  const dynamicDepartmentOptions: SelectOption[] = React.useMemo(() => {
    if (dbDepartments.length > 0) {
      return dbDepartments.map((d) => ({
        value: d.name,
        label: `${d.name} (${d.code})`,
        description: `Naming Series: ${d.namingSeriesPrefix} → Next: ${d.nextContractNumber}`,
      }));
    }
    return DEPARTMENT_SELECT_OPTIONS;
  }, [dbDepartments]);

  const dynamicSubsidiaryOptions: SelectOption[] = React.useMemo(() => {
    return dbSubsidiaries.map((s) => ({
      value: s.id,
      label: `${s.name} (${s.currency})`,
      description: `${s.country} • Default Currency: ${s.currency}`,
    }));
  }, [dbSubsidiaries]);

  const dynamicOwnerOptions: SelectOption[] = React.useMemo(() => {
    if (dbUsers.length > 0) {
      return dbUsers.map((u) => ({
        value: u.name,
        label: `${u.name} (${u.jobTitle})`,
        description: u.email,
      }));
    }
    return ASSIGNED_OWNER_OPTIONS;
  }, [dbUsers]);

  const dynamicCounterpartyOptions: SelectOption[] = React.useMemo(() => {
    if (dbCounterparties.length > 0) {
      return dbCounterparties.map((c) => ({
        value: c.id,
        label: `${c.name} — ${c.legalName || c.name}`,
      }));
    }
    return COUNTERPARTY_OPTIONS;
  }, [dbCounterparties]);

  const selectedCounterpartyObj = React.useMemo(
    () => dbCounterparties.find((c) => c.id === formData.counterpartyId),
    [dbCounterparties, formData.counterpartyId]
  );

  const selectedDepartmentObj = React.useMemo(
    () => dbDepartments.find((d) => d.name === formData.department),
    [dbDepartments, formData.department]
  );

  const handleInputChange = (field: string, val: any) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  // Selecting a Department automatically populates Contract Reference Number from its DB Naming Series
  const handleDepartmentSelect = (deptName: string) => {
    const matchedDept = dbDepartments.find((d) => d.name === deptName);
    let nextRef = matchedDept?.nextContractNumber || "";
    if (!nextRef) {
      const words = deptName.replace(/[^a-zA-Z\s]/g, " ").split(/\s+/).filter(Boolean);
      const short =
        words.length >= 2
          ? (words[0].slice(0, 2) + words[1][0]).toUpperCase()
          : (deptName.slice(0, 3) || "DPT").toUpperCase();
      nextRef = `MKT-${short}-${new Date().getFullYear()}-001`;
    }

    const linkedSub = matchedDept?.subsidiaryId
      ? dbSubsidiaries.find((s) => s.id === matchedDept.subsidiaryId)
      : undefined;

    setFormData((prev) => ({
      ...prev,
      department: deptName,
      contractNumber: nextRef,
      ...(linkedSub && !prev.subsidiaryId
        ? { subsidiaryId: linkedSub.id, currency: linkedSub.currency }
        : !prev.currency && matchedDept?.currency
          ? { currency: matchedDept.currency }
          : {}),
    }));
  };

  // Selecting an Internal Subsidiary automatically sets the Contract Currency from entity settings
  const handleSubsidiarySelect = (subId: string) => {
    const matchedSub = dbSubsidiaries.find((s) => s.id === subId);
    setFormData((prev) => ({
      ...prev,
      subsidiaryId: subId,
      currency: matchedSub?.currency || prev.currency || "KES",
    }));
  };

  // Selecting a Registered Counterparty automatically populates its registered Signatory Name & Email from DB
  const handleCounterpartySelect = (partyId: string) => {
    const matchedParty = dbCounterparties.find((c) => c.id === partyId);
    const primarySig = matchedParty?.signatories?.[0];
    setFormData((prev) => ({
      ...prev,
      counterpartyId: partyId,
      signatoryName: primarySig
        ? `${primarySig.name} (${primarySig.title})`
        : matchedParty
          ? `${matchedParty.name} Authorized Signatory`
          : "",
      signatoryEmail: primarySig?.email || matchedParty?.email || "",
    }));
  };

  // Selecting a Contract Type automatically loads the assigned Contract Template (if no external file uploaded)
  const handleContractTypeSelect = (typeVal: string) => {
    const matchedTpl =
      dbTemplates.find(
        (t) => t.contractType.toLowerCase() === typeVal.toLowerCase()
      ) || dbTemplates[0];

    setFormData((prev) => {
      const nextState = {
        ...prev,
        contractTypeId: typeVal,
        templateId: matchedTpl?.id || prev.templateId,
      };
      if (!prev.uploadedFileName && matchedTpl) {
        nextState.content = interpolateTemplateHtml(matchedTpl.contentHtml, nextState);
      }
      return nextState;
    });
  };

  // Toggling any of the 4 Protective Clauses inserts or removes its clause section in the editor
  const handleToggleProtectiveClause = (
    field: "includeIndemnity" | "includeIPAssignment" | "includeDPA" | "includeAuditRights"
  ) => {
    const def = PROTECTIVE_CLAUSE_DEFINITIONS.find((d) => d.field === field);
    if (!def) return;

    setFormData((prev) => {
      const nextChecked = !prev[field];
      let nextContent = prev.content || "";
      if (nextChecked) {
        if (!nextContent.includes(def.markerId)) {
          nextContent = `${nextContent}\n${def.htmlBlock}`;
        }
      } else {
        const regex = new RegExp(
          `<div data-clause="${def.markerId}">[\\s\\S]*?<\\/div>`,
          "gi"
        );
        nextContent = nextContent.replace(regex, "");
      }
      return {
        ...prev,
        [field]: nextChecked,
        content: nextContent,
      };
    });
  };

  const handleResetDraftForm = () => {
    setFormData(EMPTY_CONTRACT_FORM);
    setActiveStep(1);
    try {
      sessionStorage.removeItem("mkataba_new_contract_form_draft");
      sessionStorage.removeItem("mkataba_new_contract_step");
    } catch {
      // Ignore
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedRawFile(file);
    setParsingFile(true);
    setParseFeedback(null);
    const cleanFileTitle = file.name
      .replace(/\.(pdf|docx|doc|txt)$/i, "")
      .replace(/[_-]+/g, " ");
    setFormData((prev) => ({
      ...prev,
      uploadedFileName: file.name,
      title: prev.title.trim() ? prev.title : cleanFileTitle,
    }));

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "parse_only");
      fd.append("uploadedBy", formData.assignedOwner);

      const res = await fetch("/api/v1/documents/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (json?.success && json.parsed) {
        const p = json.parsed;
        setUploadedDocMeta({
          fileName: p.fileName,
          fileUrl: json.fileUrl,
          mimeType: p.mimeType,
          fileSizeFormatted: p.fileSizeFormatted,
          pageCount: p.pageCount,
          sha256Hash: p.sha256Hash,
          serialNumber: p.serialNumber,
        });

        setFormData((prev) => ({
          ...prev,
          title: prev.title.trim() ? prev.title : p.extractedMetadata.suggestedTitle,
          value: String(p.extractedMetadata.estimatedValue || prev.value),
          currency: p.extractedMetadata.currency || prev.currency,
          governingLaw: p.extractedMetadata.governingLaw || prev.governingLaw,
          uploadedFileName: p.fileName,
          content: p.rawText || prev.content,
        }));

        setParseFeedback(
          `Uploaded & parsed "${p.fileName}" (${p.pageCount} page(s), SHA-256: ${p.sha256Hash.slice(0, 12)}...) into Vault Storage.`
        );
      } else {
        setParseFeedback(`Attached "${file.name}" ready to save into repository.`);
      }
    } catch {
      setParseFeedback(`Attached "${file.name}" ready for contract creation.`);
    } finally {
      setParsingFile(false);
    }
  };

  const handleNextStep = () => {
    if (activeStep < STEPS.length) {
      setActiveStep((s) => s + 1);
    }
  };

  const handlePrevStep = () => {
    if (activeStep > 1) {
      setActiveStep((s) => s - 1);
    }
  };

  const handleSubmit = async (
    status: "draft" | "internal_review" | "active",
    openInAuthoringStudio = false
  ) => {
    setSubmitting(true);
    try {
      const selectedCompany =
        dbCounterparties.find((c) => c.id === formData.counterpartyId) ||
        MOCK_COMPANIES.find((c) => c.id === formData.counterpartyId) ||
        dbCounterparties[0];
      const isExec = initiationMode === "executed" || formData.isExecutedUpload;
      const finalStatus = isExec ? "active" : status;

      // If a raw file was selected and we haven't finished upload meta yet, upload it directly now
      let finalUploadedMeta = uploadedDocMeta;
      if (selectedRawFile && !finalUploadedMeta) {
        try {
          const fd = new FormData();
          fd.append("file", selectedRawFile);
          fd.append("mode", "parse_only");
          fd.append("uploadedBy", formData.assignedOwner);
          const upRes = await fetch("/api/v1/documents/upload", {
            method: "POST",
            body: fd,
          });
          const upJson = await upRes.json();
          if (upJson?.success && upJson.parsed) {
            finalUploadedMeta = {
              fileName: upJson.parsed.fileName,
              fileUrl: upJson.fileUrl,
              mimeType: upJson.parsed.mimeType,
              fileSizeFormatted: upJson.parsed.fileSizeFormatted,
              pageCount: upJson.parsed.pageCount,
              sha256Hash: upJson.parsed.sha256Hash,
              serialNumber: upJson.parsed.serialNumber,
            };
          }
        } catch {
          // Proceed with contract creation
        }
      }

      const selectedWorkflow =
        dbWorkflows.find((w) => w.id === formData.workflowId) || dbWorkflows[0];
      const selectedSub =
        dbSubsidiaries.find((s) => s.id === formData.subsidiaryId) ||
        dbSubsidiaries[0];

      const res = await fetch("/api/v1/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title:
            formData.title.trim() ||
            formData.uploadedFileName.replace(/\.(pdf|docx|doc|txt)$/i, "") ||
            "Enterprise Commercial Master Agreement",
          contractNumber:
            formData.contractNumber.trim() ||
            selectedDepartmentObj?.nextContractNumber ||
            `MKT-${new Date().getFullYear()}-001`,
          contractTypeId:
            formData.contractTypeId || "Master Services Agreement (MSA)",
          contractType:
            formData.contractTypeId || "Master Services Agreement (MSA)",
          workflowId: selectedWorkflow?.id || "WF-CORP-5STAGE",
          workflowName:
            selectedWorkflow?.name ||
            "Standard 5-Stage HQ Officer → HOD → Legal → Signatures → HOD Adoption",
          workflowSteps: selectedWorkflow?.steps || [],
          subsidiaryId: selectedSub?.id,
          department: formData.department || "Legal & General Counsel",
          assignedOwner: formData.assignedOwner || "Amina Al-Mansoor",
          counterpartyId: selectedCompany?.id || formData.counterpartyId,
          counterpartyName: selectedCompany?.name || "Counterparty",
          signatoryName: formData.signatoryName,
          governingLaw:
            formData.governingLaw ||
            "Republic of Kenya - High Court Commercial & Tax Division (Nairobi)",
          value: Number(formData.value || 0),
          currency: formData.currency || selectedSub?.currency || "KES",
          paymentTerms:
            PAYMENT_TERMS_OPTIONS.find((p) => p.value === formData.paymentTerms)?.label ||
            "Net 30 Days",
          effectiveDate:
            formData.effectiveDate || new Date().toISOString().split("T")[0],
          expirationDate:
            formData.expirationDate ||
            new Date(Date.now() + 365 * 86400000).toISOString().split("T")[0],
          autoRenew: formData.autoRenew,
          renewalNoticeDays: Number(formData.renewalNoticeDays || 60),
          liabilityCap: "100% of Preceding 12 Months Fees",
          status: finalStatus,
          isExecutedUpload: isExec,
          content: formData.content,
          uploadedDocument: finalUploadedMeta,
        }),
      });
      const json = await res.json();
      setSubmitting(false);
      if (json?.success && json.data?.id) {
        try {
          sessionStorage.removeItem("mkataba_new_contract_form_draft");
          sessionStorage.removeItem("mkataba_new_contract_step");
          sessionStorage.removeItem("mkataba_contracts_cache");
        } catch {
          // Ignore
        }
        const targetContractUrl = contractUrl({
          id: json.data.id,
          contractNumber: json.data.contractNumber || formData.contractNumber,
          title: formData.title,
        });
        if (openInAuthoringStudio) {
          router.push(`/authoring?id=${json.data.id}`);
        } else if (isExec) {
          router.push(`${targetContractUrl}?tab=document_viewer`);
        } else {
          router.push(targetContractUrl);
        }
        return;
      }
    } catch {
      setSubmitting(false);
    }
    router.push("/contracts");
  };

  return (
    <div className="w-full space-y-5 pb-12 animate-in fade-in duration-300">
      {/* Globally Mounted Hidden File Input so Upload Works in All Steps & Modes */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.doc,.txt"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Top Breadcrumb & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-0.5">
          <Link
            href="/contracts"
            className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Contracts</span>
          </Link>
          <h1 className="text-[18px] font-semibold tracking-tight text-foreground leading-snug">
            New Contract
          </h1>
          <p className="text-[12px] text-muted-foreground">
            Choose one starting point below — your progress is saved automatically.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={handleResetDraftForm}
            className="h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors inline-flex items-center gap-1.5"
            title="Clear form and start fresh"
          >
            <RotateCcw className="size-3.5" />
            <span>Reset</span>
          </button>

          {initiationMode !== "executed" && (
            <button
              type="button"
              onClick={() => {
                setSavedDraft(true);
                handleSubmit("draft", true);
              }}
              disabled={submitting}
              className="h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted transition-colors inline-flex items-center gap-1.5"
            >
              <Scale className="size-3.5 text-primary" />
              <span>Save Draft</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              handleSubmit(initiationMode === "executed" ? "active" : "internal_review")
            }
            disabled={submitting}
            className="h-8 rounded-lg bg-primary px-4 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 transition-all shadow-2xs disabled:opacity-50"
          >
            {submitting
              ? "Saving..."
              : initiationMode === "executed"
                ? "Archive Signed Contract"
                : "Save & Route for Review"}
          </button>
        </div>
      </div>

      {/* Crystal-Clear Radio Starting-Point Chooser (Pick ONE Path) */}
      <div className="rounded-xl border border-border bg-card p-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-semibold text-foreground">
            Select how you want to start this contract
          </span>
          <span className="text-[11px] text-muted-foreground">
            Choose one starting path
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {[
            {
              mode: "header" as const,
              executed: false,
              icon: FileText,
              title: "Draft from Template",
              badge: "Author Online",
              desc: "Fill key parameters, load a standard clause template, and route for approvals.",
            },
            {
              mode: "upload_draft" as const,
              executed: false,
              icon: UploadCloud,
              title: "Import Draft for Review",
              badge: "Counterparty Paper",
              desc: "Upload a Word or PDF draft to redline, collaborate, and approve.",
            },
            {
              mode: "executed" as const,
              executed: true,
              icon: FileCheck2,
              title: "Archive Signed Contract",
              badge: "Already Executed",
              desc: "Log an already-signed contract directly into active renewal & obligation tracking.",
            },
          ].map((opt) => {
            const active = initiationMode === opt.mode;
            const Icon = opt.icon;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => {
                  setInitiationMode(opt.mode);
                  handleInputChange("isExecutedUpload", opt.executed);
                }}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all flex items-start gap-2.5",
                  active
                    ? "border-primary bg-indigo-50/40 ring-1 ring-primary/30"
                    : "border-border bg-background/50 hover:bg-muted/40"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                    active ? "border-primary bg-primary" : "border-slate-300 bg-white"
                  )}
                >
                  {active && <span className="size-1.5 rounded-full bg-white" />}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Icon className={cn("size-3.5 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
                    <span className="text-[12.5px] font-semibold text-foreground">{opt.title}</span>
                    <span className="rounded bg-muted px-1.5 py-0.2 text-[10px] font-medium text-muted-foreground">
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated Fast Upload & Parameter Card when Mode 2 or Mode 3 is Selected */}
      {(initiationMode === "upload_draft" || initiationMode === "executed") && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-bold text-foreground">
                {initiationMode === "executed"
                  ? "Upload Active / Executed Contract & Set Reference Parameters"
                  : "Upload Draft Contract Document (.DOCX or .PDF) for Parsing & Review"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {initiationMode === "executed"
                  ? "Upload the signed document for reference viewing and define its commercial & renewal parameters below."
                  : "Upload the draft file to automatically extract clauses and pre-fill the contract parameters below."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors flex items-center gap-1.5 self-start"
            >
              <UploadCloud className="size-4" />
              <span>
                {formData.uploadedFileName ? "Replace Document" : "Select .PDF or .DOCX File"}
              </span>
            </button>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border border-dashed border-border rounded-xl p-6 text-center bg-muted/20 hover:border-foreground/40 transition-colors cursor-pointer space-y-2"
          >
            <UploadCloud className="size-7 mx-auto text-muted-foreground" />
            <div className="text-xs font-semibold text-foreground">
              {parsingFile
                ? "Parsing document & uploading to vault..."
                : formData.uploadedFileName
                  ? `Uploaded: ${formData.uploadedFileName}`
                  : "Click here to choose a .PDF or .DOCX file from your computer"}
            </div>
            {parseFeedback && (
              <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {parseFeedback}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Contract Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleInputChange("title", e.target.value)}
                placeholder="e.g. Safaricom Dark Fiber Master Services Agreement"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-foreground"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Reference Number (Auto-Populates by Department)
              </label>
              <input
                type="text"
                value={formData.contractNumber}
                onChange={(e) => handleInputChange("contractNumber", e.target.value)}
                placeholder="Select Department to auto-generate..."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-mono text-foreground outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Owning Department *
              </label>
              <ModernSelect
                options={dynamicDepartmentOptions}
                value={formData.department}
                onChange={handleDepartmentSelect}
                placeholder="Select department (generates Reference #)..."
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-semibold text-muted-foreground">
                  Registered Counterparty *
                </label>
                <Link
                  href="/parties/new"
                  className="text-[10px] font-semibold text-foreground hover:underline"
                >
                  + Onboard Counterparty
                </Link>
              </div>
              <ModernSelect
                options={dynamicCounterpartyOptions}
                value={formData.counterpartyId}
                onChange={handleCounterpartySelect}
                placeholder="Select registered counterparty..."
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Contract Classification &amp; Type *
              </label>
              <ModernSelect
                options={dynamicTypeOptions}
                value={formData.contractTypeId}
                onChange={handleContractTypeSelect}
                placeholder="Select contract classification..."
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Contract Value
              </label>
              <div className="relative">
                <Banknote className="absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
                <input
                  type="number"
                  value={formData.value}
                  onChange={(e) => handleInputChange("value", e.target.value)}
                  placeholder="e.g. 2500000"
                  className="w-full rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-xs text-foreground outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Currency (From Entity Settings)
              </label>
              <ModernSelect
                options={CURRENCY_OPTIONS}
                value={formData.currency}
                onChange={(val) => handleInputChange("currency", val)}
                placeholder="Select currency..."
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Renewal Notice Cutoff (Days)
              </label>
              <input
                type="number"
                value={formData.renewalNoticeDays}
                onChange={(e) => handleInputChange("renewalNoticeDays", e.target.value)}
                placeholder="e.g. 60"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Effective Date
              </label>
              <ModernDatePicker
                value={formData.effectiveDate}
                onChange={(val) => handleInputChange("effectiveDate", val)}
                size="compact"
                placeholder="Select effective date"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Expiration Date
              </label>
              <ModernDatePicker
                value={formData.expirationDate}
                onChange={(val) => handleInputChange("expirationDate", val)}
                min={formData.effectiveDate || undefined}
                showTermPresets
                size="compact"
                placeholder="Select expiration date"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Governing Law &amp; Jurisdiction
              </label>
              <ModernSelect
                options={GOVERNING_LAW_OPTIONS}
                value={formData.governingLaw}
                onChange={(val) => handleInputChange("governingLaw", val)}
                placeholder="Select governing law..."
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 pt-1">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-semibold text-muted-foreground">
                  Attach Approval Workflow Blueprint *
                </label>
                <Link
                  href="/workflows"
                  className="text-[11px] font-semibold text-foreground hover:underline"
                >
                  + Build Custom Workflow in Workflow Builder
                </Link>
              </div>
              <ModernSelect
                options={dynamicWorkflowOptions}
                value={formData.workflowId}
                onChange={(val) => handleInputChange("workflowId", val)}
              />
              <div className="mt-2 flex items-center flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                <span className="font-semibold text-foreground">Stages:</span>
                {(
                  dbWorkflows.find((w) => w.id === formData.workflowId)?.steps ||
                  dbWorkflows[0]?.steps ||
                  []
                ).map((st, idx, arr) => (
                  <React.Fragment key={st.order}>
                    <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground">
                      {st.order}. {st.title}
                    </span>
                    {idx < arr.length - 1 && <span>→</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            {initiationMode === "upload_draft" && (
              <button
                type="button"
                onClick={() => handleSubmit("draft", true)}
                disabled={submitting}
                className="rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                Save &amp; Open in Authoring Studio
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                handleSubmit(initiationMode === "executed" ? "active" : "internal_review")
              }
              disabled={submitting}
              className="rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all"
            >
              {submitting
                ? "Saving..."
                : initiationMode === "executed"
                  ? "Save Active Contract & View Document →"
                  : "Create Contract & Open Dossier →"}
            </button>
          </div>
        </div>
      )}

      {/* Stepper Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-1.5 rounded-2xl border border-border bg-card shadow-2xs">
        {STEPS.map((s) => {
          const isActive = activeStep === s.id;
          const isCompleted = activeStep > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveStep(s.id)}
              className={cn(
                "flex items-center gap-2.5 p-2.5 rounded-xl text-left transition-all",
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                  : isCompleted
                    ? "hover:bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground opacity-80"
              )}
            >
              <div
                className={cn(
                  "size-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold",
                  isActive
                    ? "bg-white/20 text-white"
                    : isCompleted
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground"
                )}
              >
                {isCompleted ? <Check className="size-3.5" /> : s.id}
              </div>
              <div className="truncate">
                <div className="text-xs font-semibold truncate leading-tight">{s.title}</div>
                <div
                  className={cn(
                    "text-[10px] truncate hidden md:block",
                    isActive ? "text-white/80" : "text-muted-foreground"
                  )}
                >
                  {s.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Multi-Step Form Container */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xs space-y-6">
        {/* =========================================================================
            STEP 1: AGREEMENT IDENTITY & METADATA
           ========================================================================= */}
        {activeStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-border pb-4">
              <h2 className="text-[14px] font-semibold text-foreground">
                Step 1: Agreement Identity &amp; Department Naming Series
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Select a Department first to auto-populate the Contract Reference Number from its Naming Series, then select the Contract Classification.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Official Contract Title <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  placeholder="e.g. Master Cloud Services & Data Processing Agreement"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground block">
                    Responsible Corporate Department <span className="text-destructive">*</span>
                  </label>
                  <Link
                    href="/departments/new"
                    className="text-[11px] font-semibold text-foreground hover:underline"
                  >
                    + New Department / Series
                  </Link>
                </div>
                <ModernSelect
                  value={formData.department}
                  onChange={handleDepartmentSelect}
                  options={dynamicDepartmentOptions}
                  placeholder="Select department to auto-generate Reference #..."
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground block">
                    Contract Reference Number (Naming Series)
                  </label>
                  {selectedDepartmentObj && (
                    <span className="text-[10px] font-mono text-muted-foreground">
                      Series: <strong className="text-foreground">{selectedDepartmentObj.namingSeriesPrefix}</strong>
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={formData.contractNumber}
                  onChange={(e) => handleInputChange("contractNumber", e.target.value)}
                  placeholder="Auto-populates when Department is selected (e.g. MKT-ICT-2026-001)"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm font-mono text-foreground font-bold shadow-2xs"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground block">
                    Contract Classification &amp; Type <span className="text-destructive">*</span>
                  </label>
                  <Link
                    href="/templates"
                    className="text-[11px] font-semibold text-foreground hover:underline"
                  >
                    Manage Type Templates →
                  </Link>
                </div>
                <ModernSelect
                  value={formData.contractTypeId}
                  onChange={handleContractTypeSelect}
                  options={dynamicTypeOptions}
                  placeholder="Select contract classification (auto-loads assigned template)..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Assigned Contract Owner / Legal Counsel
                </label>
                <ModernSelect
                  value={formData.assignedOwner}
                  onChange={(val) => handleInputChange("assignedOwner", val)}
                  options={dynamicOwnerOptions}
                  placeholder="Select assigned contract owner..."
                />
              </div>

              <div className="md:col-span-2 space-y-1.5 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground block">
                    Select &amp; Attach Approval Workflow Blueprint
                  </label>
                  <Link
                    href="/workflows"
                    className="text-xs font-semibold text-foreground hover:underline"
                  >
                    + Open Workflow Builder
                  </Link>
                </div>
                <ModernSelect
                  value={formData.workflowId}
                  onChange={(val) => handleInputChange("workflowId", val)}
                  options={dynamicWorkflowOptions}
                />
                <div className="flex items-center flex-wrap gap-1.5 pt-1 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Workflow Route:</span>
                  {(
                    dbWorkflows.find((w) => w.id === formData.workflowId)?.steps ||
                    dbWorkflows[0]?.steps ||
                    []
                  ).map((st, idx, arr) => (
                    <React.Fragment key={st.order}>
                      <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground">
                        {st.order}. {st.title} ({st.role})
                      </span>
                      {idx < arr.length - 1 && <span>→</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 2: COUNTERPARTY & LEGAL ENTITY
           ========================================================================= */}
        {activeStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-border pb-4">
              <h2 className="text-[14px] font-semibold text-foreground">
                Step 2: Counterparty Entity, Internal Subsidiary &amp; Authorized Signatory
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Select your Internal Contracting Entity (sets default Currency) and the Registered Counterparty (auto-populates registered Signatories).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {dynamicSubsidiaryOptions.length > 0 && (
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    Internal Contracting Entity / Subsidiary (Sets Default Contract Currency)
                  </label>
                  <ModernSelect
                    value={formData.subsidiaryId}
                    onChange={handleSubsidiarySelect}
                    options={dynamicSubsidiaryOptions}
                    placeholder="Select internal contracting entity..."
                  />
                </div>
              )}

              <div className="md:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground block">
                    Select Registered Counterparty <span className="text-destructive">*</span>
                  </label>
                  <Link
                    href="/parties/new"
                    className="text-xs font-semibold text-foreground hover:underline"
                  >
                    + Onboard New Counterparty
                  </Link>
                </div>
                <ModernSelect
                  value={formData.counterpartyId}
                  onChange={handleCounterpartySelect}
                  options={dynamicCounterpartyOptions}
                  placeholder="Select a registered counterparty..."
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground block">
                    Counterparty Signatory Name
                  </label>
                  <span className="text-[10px] text-muted-foreground">
                    Auto-filled from Counterparty or type manually
                  </span>
                </div>
                <input
                  type="text"
                  value={formData.signatoryName}
                  onChange={(e) => handleInputChange("signatoryName", e.target.value)}
                  placeholder="Select counterparty above or enter signatory name..."
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
                {selectedCounterpartyObj?.signatories &&
                  selectedCounterpartyObj.signatories.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] text-muted-foreground">
                        Registered Signatories:
                      </span>
                      {selectedCounterpartyObj.signatories.map((sig) => (
                        <button
                          key={sig.id}
                          type="button"
                          onClick={() => {
                            handleInputChange(
                              "signatoryName",
                              `${sig.name} (${sig.title})`
                            );
                            handleInputChange("signatoryEmail", sig.email);
                          }}
                          className="rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-semibold text-foreground hover:bg-muted"
                        >
                          {sig.name} ({sig.title})
                        </button>
                      ))}
                    </div>
                  )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Signatory Email Address
                </label>
                <input
                  type="email"
                  value={formData.signatoryEmail}
                  onChange={(e) => handleInputChange("signatoryEmail", e.target.value)}
                  placeholder="e.g. signatory@counterparty.com"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground font-medium shadow-2xs"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Governing Law &amp; Dispute Resolution Jurisdiction <span className="text-destructive">*</span>
                </label>
                <ModernSelect
                  options={GOVERNING_LAW_OPTIONS}
                  value={formData.governingLaw}
                  onChange={(val) => handleInputChange("governingLaw", val)}
                  placeholder="Select governing law & dispute jurisdiction..."
                />
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 3: COMMERCIAL TERMS & FINANCIALS
           ========================================================================= */}
        {activeStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-border pb-4">
              <h2 className="text-[14px] font-semibold text-foreground">
                Step 3: Commercial Terms, Valuation &amp; Milestone Horizon
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Define the financial commitment, billing schedule, effective dates, and renewal notice obligations.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Total Contract Valuation
                </label>
                <div className="relative">
                  <Banknote className="absolute left-3.5 top-2.5 size-4 text-muted-foreground" />
                  <input
                    type="number"
                    value={formData.value}
                    onChange={(e) => handleInputChange("value", e.target.value)}
                    placeholder="Enter contract valuation amount (e.g. 4500000)"
                    className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-xs sm:text-sm font-bold text-foreground tabular-nums shadow-2xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground block">
                    Contract Currency
                  </label>
                  <span className="text-[10px] text-muted-foreground">
                    From Entity Settings
                  </span>
                </div>
                <ModernSelect
                  value={formData.currency}
                  onChange={(val) => handleInputChange("currency", val)}
                  options={CURRENCY_OPTIONS}
                  placeholder="Select currency..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Effective Commencement Date
                </label>
                <ModernDatePicker
                  value={formData.effectiveDate}
                  onChange={(val) => handleInputChange("effectiveDate", val)}
                  size="default"
                  placeholder="Select commencement date"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Expiration Date
                </label>
                <ModernDatePicker
                  value={formData.expirationDate}
                  onChange={(val) => handleInputChange("expirationDate", val)}
                  min={formData.effectiveDate || undefined}
                  showTermPresets
                  size="default"
                  placeholder="Select expiration date"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Payment Schedule
                </label>
                <ModernSelect
                  value={formData.paymentTerms}
                  onChange={(val) => handleInputChange("paymentTerms", val)}
                  options={PAYMENT_TERMS_OPTIONS}
                  placeholder="Select payment schedule..."
                />
              </div>

              {/* Auto Renewal Section (Using Sleek Switch Instead of Checkbox) */}
              <div className="md:col-span-3 p-4 rounded-xl border border-border bg-muted/30 space-y-3">
                <div
                  onClick={() => handleInputChange("autoRenew", !formData.autoRenew)}
                  className="flex items-center justify-between cursor-pointer select-none"
                >
                  <div>
                    <div className="font-bold text-xs text-foreground">
                      Automated Contract Renewal
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Automatically extends for 12 months and schedules a renewal cutoff alert on the Obligation Calendar unless cancelled prior to deadline.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={formData.autoRenew}
                    className={cn(
                      "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                      formData.autoRenew ? "bg-primary" : "bg-muted-foreground/30"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block size-3.5 transform rounded-full bg-background transition-transform",
                        formData.autoRenew ? "translate-x-4" : "translate-x-1"
                      )}
                    />
                  </button>
                </div>

                {formData.autoRenew && (
                  <div className="pt-2 border-t border-border flex items-center gap-3 text-xs">
                    <span className="text-muted-foreground font-medium">
                      Cancellation Notice Period:
                    </span>
                    <input
                      type="number"
                      value={formData.renewalNoticeDays}
                      onChange={(e) => handleInputChange("renewalNoticeDays", e.target.value)}
                      className="w-20 rounded-lg border border-input bg-background px-2.5 py-1 text-xs font-bold text-center tabular-nums"
                    />
                    <span className="text-muted-foreground">
                      calendar days prior to expiration
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 4: CLAUSES, ASSIGNED TEMPLATE & SMART WORD-STYLE WYSIWYG EDITOR
           ========================================================================= */}
        {activeStep === 4 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-border pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-semibold text-foreground">
                  Step 4: Protective Clause Switches, Assigned Template &amp; Word Editor
                </h2>
                <p className="text-xs text-muted-foreground font-medium">
                  Toggle protective clauses (automatically inserted into the agreement), load a template assigned to your Contract Type, or upload an external document.
                </p>
              </div>
              <Link
                href="/templates"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted self-start"
              >
                <BookOpen className="size-3.5" />
                <span>Design &amp; Assign Templates →</span>
              </Link>
            </div>

            {/* 4 Standard Protective Clauses with Switches & Plain-English Explanation of What Each Does */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PROTECTIVE_CLAUSE_DEFINITIONS.map((def) => {
                const isChecked = Boolean(formData[def.field]);
                return (
                  <div
                    key={def.field}
                    onClick={() => handleToggleProtectiveClause(def.field)}
                    className={cn(
                      "p-4 rounded-xl border transition-all cursor-pointer select-none space-y-2",
                      isChecked
                        ? "border-foreground/50 bg-muted/30"
                        : "border-border bg-background hover:bg-muted/20"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs font-bold text-foreground">
                        {def.title}
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isChecked}
                        className={cn(
                          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                          isChecked ? "bg-primary" : "bg-muted-foreground/30"
                        )}
                      >
                        <span
                          className={cn(
                            "inline-block size-3.5 transform rounded-full bg-background transition-transform",
                            isChecked ? "translate-x-4" : "translate-x-1"
                          )}
                        />
                      </button>
                    </div>
                    <p className="text-[11px] font-medium text-foreground/90 leading-snug">
                      {def.shortDesc}
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed border-t border-border/60 pt-1.5">
                      {def.whyNeeded}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Template Loader Bar (When No External Document Is Uploaded) */}
            <div className="rounded-xl border border-border bg-muted/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <BookOpen className="size-4 text-foreground" />
                  <span>Contract Template Assigned to Classification</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Select a template below to populate the Word Editor with your entered Counterparty, Reference #, Dates, and Protective Clauses.
                </p>
              </div>
              <div className="w-full sm:w-80">
                <ModernSelect
                  value={formData.templateId}
                  onChange={(tplId) => {
                    const tpl = dbTemplates.find((t) => t.id === tplId);
                    if (tpl) {
                      setFormData((prev) => ({
                        ...prev,
                        templateId: tpl.id,
                        content: interpolateTemplateHtml(tpl.contentHtml, prev),
                      }));
                    }
                  }}
                  options={dbTemplates.map((t) => ({
                    value: t.id,
                    label: `${t.name} (${t.version})`,
                    description: `Assigned to: ${t.contractType}`,
                  }))}
                  placeholder="Choose a contract template to load..."
                />
              </div>
            </div>

            {/* Optional DOCX / PDF Document Upload Area */}
            <div className="rounded-xl border border-dashed border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-muted/10">
              <div className="flex items-center gap-3">
                <UploadCloud className="size-6 text-muted-foreground shrink-0" />
                <div>
                  <div className="text-xs font-bold text-foreground">
                    Or Upload an External Contract Document (.DOCX / .PDF)
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Uploading a file extracts its text into the editor below and attaches the file to the contract dossier.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={parsingFile}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-card text-foreground text-xs font-semibold hover:bg-muted transition-colors"
                >
                  <UploadCloud className="size-3.5" />
                  <span>
                    {parsingFile
                      ? "Parsing..."
                      : formData.uploadedFileName
                        ? `Uploaded: ${formData.uploadedFileName}`
                        : "Upload .DOCX / .PDF"}
                  </span>
                </button>

                <div
                  onClick={() =>
                    handleInputChange("isExecutedUpload", !formData.isExecutedUpload)
                  }
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card text-xs font-semibold text-foreground cursor-pointer select-none"
                >
                  <span>Already Executed (Active)</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={formData.isExecutedUpload}
                    className={cn(
                      "relative inline-flex h-4 w-8 shrink-0 items-center rounded-full transition-colors",
                      formData.isExecutedUpload ? "bg-primary" : "bg-muted-foreground/30"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block size-3 transform rounded-full bg-background transition-transform",
                        formData.isExecutedUpload ? "translate-x-4" : "translate-x-0.5"
                      )}
                    />
                  </button>
                </div>
              </div>
            </div>

            {parseFeedback && (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                {parseFeedback}
              </div>
            )}

            {/* Smart Word-Style WYSIWYG Contract Editor with Company Logo Support */}
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-foreground">
                  Smart Contract Word Editor (Bold, Underline, Strikethrough, Numbered Clauses &amp; Company Logo)
                </label>
                <span className="text-[11px] text-muted-foreground">
                  Downloads as a formatted Word (.doc) document with your Company Logo &amp; Execution Seal
                </span>
              </div>
              <ContractWysiwygEditor
                value={formData.content}
                onChange={(html) => handleInputChange("content", html)}
                companyName={
                  dbSubsidiaries.find((s) => s.id === formData.subsidiaryId)?.name ||
                  "Mkataba Pan-African Holdings Ltd"
                }
                contractNumber={formData.contractNumber || "MKT-2026-001"}
                minHeight="400px"
              />
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 5: REVIEW & PRE-FLIGHT CHECK
           ========================================================================= */}
        {activeStep === 5 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-border pb-4">
              <h2 className="text-[14px] font-semibold text-foreground">
                Step 5: Pre-Flight Review &amp; Validation Check
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Verify your contract metadata and attached workflow before saving to the repository.
              </p>
            </div>

            {/* Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground font-medium">Contract Title</span>
                <div className="font-bold text-foreground">{formData.title || "Not specified yet"}</div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground font-medium">Reference Code &amp; Department</span>
                <div className="font-mono font-bold text-foreground">
                  {formData.contractNumber || "Auto-generated on save"} • {formData.department || "Unselected"}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground font-medium">Counterparty &amp; Signatory</span>
                <div className="font-bold text-foreground">
                  {selectedCounterpartyObj?.name || "Unselected"}{" "}
                  {formData.signatoryName ? `(${formData.signatoryName})` : ""}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground font-medium">Total Value</span>
                <div className="font-bold text-foreground">
                  {formData.value
                    ? `${formData.currency || "KES"} ${Number(formData.value).toLocaleString()}`
                    : "Non-Monetary / Not specified"}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground font-medium">Effective Term</span>
                <div className="font-semibold text-foreground">
                  {formData.effectiveDate || "TBD"} to {formData.expirationDate || "TBD"}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-muted-foreground font-medium">Auto-Renewal</span>
                <div className="font-semibold text-foreground">
                  {formData.autoRenew ? `Yes (${formData.renewalNoticeDays} days notice)` : "Fixed Term"}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Navigation Footer */}
        <div className="flex items-center justify-between pt-6 border-t border-border">
          <button
            type="button"
            onClick={handlePrevStep}
            disabled={activeStep === 1}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-xs font-bold text-foreground hover:bg-muted disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Previous Step</span>
          </button>

          {activeStep < STEPS.length ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-xs"
            >
              <span>Continue to Step {activeStep + 1}</span>
              <ArrowRight className="size-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                handleSubmit(initiationMode === "executed" ? "active" : "internal_review")
              }
              disabled={submitting}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-xs active:scale-[0.98] disabled:opacity-50"
            >
              <span>{submitting ? "Publishing Agreement..." : "Finalize & Submit Agreement"}</span>
              <Check className="size-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
