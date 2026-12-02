// Exam types and their labels. Kept apart from pyqs.ts, which imports zod, so islands can use them without bundling it.

const EXAM_TYPES = ["midsem", "endsem", "sessional"] as const;

type ExamType = (typeof EXAM_TYPES)[number];

const EXAM_TYPE_LABELS: Record<ExamType, string> = {
	midsem: "Mid Sem",
	endsem: "End Sem",
	sessional: "Sessional",
};

// What a paper's exam tag shows, such as Mid Sem 2 for 2025 Mar.
type ExamTag = {
	type: ExamType;
	label: string;
	date: string;
};

function isExamType(value: unknown): value is ExamType {
	return EXAM_TYPES.includes(value as ExamType);
}

export type { ExamTag, ExamType };
export { EXAM_TYPE_LABELS, EXAM_TYPES, isExamType };
