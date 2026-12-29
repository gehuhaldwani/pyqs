// Languages a paper's code can be marked with, as Shiki knows them, and the names readers see.
const CODE_LANGUAGES = {
	asm: "Assembly",
	bash: "Shell",
	c: "C",
	cpp: "C++",
	csharp: "C#",
	css: "CSS",
	go: "Go",
	html: "HTML",
	java: "Java",
	javascript: "JavaScript",
	json: "JSON",
	kotlin: "Kotlin",
	lisp: "Lisp",
	matlab: "MATLAB",
	php: "PHP",
	prolog: "Prolog",
	python: "Python",
	r: "R",
	ruby: "Ruby",
	sql: "SQL",
	swift: "Swift",
	typescript: "TypeScript",
	vb: "Visual Basic",
	verilog: "Verilog",
	xml: "XML",
} as const;

type CodeLanguage = keyof typeof CODE_LANGUAGES;

// Undefined for pseudocode, program output and anything else without colors.
function codeLanguage(lang?: string | null): CodeLanguage | undefined {
	return lang && Object.hasOwn(CODE_LANGUAGES, lang)
		? (lang as CodeLanguage)
		: undefined;
}

export type { CodeLanguage };
export { CODE_LANGUAGES, codeLanguage };
