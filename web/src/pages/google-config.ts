const CLIENT_ID: unknown = import.meta.env.VITE_GOOGLE_CLIENT_ID;
export const googleClientId = typeof CLIENT_ID === 'string' && CLIENT_ID ? CLIENT_ID : undefined;
