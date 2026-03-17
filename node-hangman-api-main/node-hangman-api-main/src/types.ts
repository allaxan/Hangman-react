export const SUPPORTED_LOCALES = ['fr-FR', 'en-GB'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export type ApiSuccessResponse = {
	word: string;
};

export type ApiErrorResponse = {
	error: string;
};

export type ApiResponse = ApiSuccessResponse | ApiErrorResponse;

export const isLocale = (value: unknown): value is Locale =>
	typeof value === 'string' && SUPPORTED_LOCALES.includes(value as Locale);
