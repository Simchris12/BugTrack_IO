import {
    SEVERITY_LABELS,
    SEVERITY_STYLES,
    STATUS_LABELS,
    STATUS_STYLES,
} from '../utils/bugMetadata';
import type { BugSeverity, BugStatus } from '../types/api';

export function StatusBadge({ status }: { status: BugStatus }) {
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}
        >
      {STATUS_LABELS[status]}
    </span>
    );
}

export function SeverityBadge({ severity }: { severity: BugSeverity }) {
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${SEVERITY_STYLES[severity]}`}
        >
      {SEVERITY_LABELS[severity]}
    </span>
    );
}