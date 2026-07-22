import { Request, Response, NextFunction } from 'express';
import session from 'express-session';
import connectPg from 'connect-pg-simple';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { pool, db } from '../db/index.ts';
import { agents, contacts } from '../db/schema.ts';
import { eq } from 'drizzle-orm';
import { AppUser } from '../services/permission.service.ts';

const PgSession = connectPg(session);

// Rate Limit
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Muitas tentativas de login. Tente novamente em 15 minutos.'
  }
});

// Helmet
export const secureHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],

      scriptSrc: [
        "'self'",
        "'unsafe-inline'",
        "https://cdn.jsdelivr.net"
      ],

      styleSrc: [
        "'self'",
        "'unsafe-inline'"
      ],

      imgSrc: [
        "'self'",
        "data:"
      ],

      fontSrc: [
        "'self'",
        "https:",
        "data:"
      ],

      connectSrc: [
        "'self'"
      ],

      objectSrc: ["'none'"],

      frameAncestors: ["'self'"],

      baseUri: ["'self'"],

      formAction: ["'self'"]
    }
  },

  hsts: false
});

// Session Middleware
export const sessionMiddleware = session({
  store: new PgSession({
    pool,
    tableName: 'session'
  }),
  secret: process.env.SESSION_SECRET || 'fallback-secret-for-dev',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000
  }
});

export interface AuthenticatedRequest extends Request {
  user?: AppUser;
  session: any;
}

export async function resolveIdentity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  if (req.session?.user) {
    req.user = req.session.user;
    return next();
  }

  const headerEmail = req.headers['x-user-email'] || req.headers['X-User-Email'];
  const headerType = req.headers['x-user-type'] || req.headers['X-User-Type'];

  if (headerEmail) {
    const email = String(headerEmail).toLowerCase().trim();
    const type = String(headerType || 'agent');

    try {
      let userRecord: AppUser | undefined;

      if (type === 'admin' || type === 'agent') {
        const agent = await db
          .select()
          .from(agents)
          .where(eq(agents.email, email))
          .limit(1);

        if (agent[0]) {
          userRecord = {
            id: agent[0].id,
            name: agent[0].name,
            email: agent[0].email,
            type: 'admin',
            role: agent[0].role || 'agent',
            companiesPermitted: agent[0].companiesPermitted
          };
        }
      } else {
        const contact = await db
          .select()
          .from(contacts)
          .where(eq(contacts.email, email))
          .limit(1);

        if (contact[0]) {
          userRecord = {
            id: contact[0].id,
            name: contact[0].name,
            email: contact[0].email,
            type: 'user',
            company: contact[0].company
          };
        }
      }

      if (userRecord) {
        req.session.user = userRecord;
        req.user = userRecord;

        console.warn(
          `[SECURITY INFO] Sessão estabelecida via Fallback de Header para: ${email}`
        );

        return next();
      }
    } catch (e) {
      console.error('Database error in resolveIdentity:', e);
    }
  }

  return res.status(401).json({
    error: 'Autenticação necessária. Sessão não encontrada.'
  });
}
