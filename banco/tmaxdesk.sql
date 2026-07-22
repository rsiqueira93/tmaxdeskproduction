--
-- PostgreSQL database dump
--

\restrict bfB0efnLvWUJvmdBoPbTVOvAxbkmGbbriNhL9zHlCeCqllvSrryOoLTIxMT8YUi

-- Dumped from database version 17.10 (Debian 17.10-1.pgdg13+1)
-- Dumped by pg_dump version 17.10 (Debian 17.10-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: drizzle; Type: SCHEMA; Schema: -; Owner: tmaxadmin
--

CREATE SCHEMA drizzle;


ALTER SCHEMA drizzle OWNER TO tmaxadmin;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: __drizzle_migrations; Type: TABLE; Schema: drizzle; Owner: tmaxadmin
--

CREATE TABLE drizzle.__drizzle_migrations (
    id integer NOT NULL,
    hash text NOT NULL,
    created_at bigint
);


ALTER TABLE drizzle.__drizzle_migrations OWNER TO tmaxadmin;

--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE; Schema: drizzle; Owner: tmaxadmin
--

CREATE SEQUENCE drizzle.__drizzle_migrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE drizzle.__drizzle_migrations_id_seq OWNER TO tmaxadmin;

--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE OWNED BY; Schema: drizzle; Owner: tmaxadmin
--

ALTER SEQUENCE drizzle.__drizzle_migrations_id_seq OWNED BY drizzle.__drizzle_migrations.id;


--
-- Name: agents; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.agents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    pass text NOT NULL,
    role text NOT NULL,
    "group" text,
    company text,
    last_seen text,
    color text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    avatar text,
    companies_permitted text,
    pass_hash text
);


ALTER TABLE public.agents OWNER TO tmaxadmin;

--
-- Name: articles; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.articles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    category text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.articles OWNER TO tmaxadmin;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    responsible_user text NOT NULL,
    action text NOT NULL,
    affected_record text,
    previous_value text,
    new_value text,
    ip text,
    browser text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.audit_logs OWNER TO tmaxadmin;

--
-- Name: brand; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.brand (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text,
    initials text,
    color text,
    phone text,
    image text,
    portal_name text,
    portal_initials text,
    portal_color text,
    portal_image text,
    login_name text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.brand OWNER TO tmaxadmin;

--
-- Name: categories; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.categories OWNER TO tmaxadmin;

--
-- Name: categories_by_company; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.categories_by_company (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    company text NOT NULL,
    category text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.categories_by_company OWNER TO tmaxadmin;

--
-- Name: companies; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.companies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.companies OWNER TO tmaxadmin;

--
-- Name: company_categories; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.company_categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    company_id uuid NOT NULL,
    category_id uuid NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.company_categories OWNER TO tmaxadmin;

--
-- Name: contacts; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.contacts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    title text,
    company text,
    email text NOT NULL,
    phone text,
    pass text NOT NULL,
    color text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    avatar text,
    pass_hash text
);


ALTER TABLE public.contacts OWNER TO tmaxadmin;

--
-- Name: departments; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.departments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    company_id uuid NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.departments OWNER TO tmaxadmin;

--
-- Name: groups; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.groups (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.groups OWNER TO tmaxadmin;

--
-- Name: notif_settings; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.notif_settings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    evt_created boolean DEFAULT true NOT NULL,
    evt_reply boolean DEFAULT true NOT NULL,
    evt_closed boolean DEFAULT true NOT NULL,
    admin_email text,
    tpl_created_subject text,
    tpl_created_body text,
    tpl_reply_subject text,
    tpl_reply_body text,
    tpl_resolved_subject text,
    tpl_resolved_body text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.notif_settings OWNER TO tmaxadmin;

--
-- Name: notifications; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id text NOT NULL,
    title text NOT NULL,
    message text NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    link text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.notifications OWNER TO tmaxadmin;

--
-- Name: password_reset_tokens; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.password_reset_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    token text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.password_reset_tokens OWNER TO tmaxadmin;

--
-- Name: replies; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.replies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id integer NOT NULL,
    author text NOT NULL,
    role text NOT NULL,
    text text NOT NULL,
    date timestamp without time zone DEFAULT now() NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.replies OWNER TO tmaxadmin;

--
-- Name: session; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.session (
    sid text NOT NULL,
    sess json NOT NULL,
    expire timestamp(6) without time zone NOT NULL
);


ALTER TABLE public.session OWNER TO tmaxadmin;

--
-- Name: slas; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.slas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    company_id uuid,
    prio text NOT NULL,
    first_response_time integer NOT NULL,
    resolution_time integer NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.slas OWNER TO tmaxadmin;

--
-- Name: templates; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.templates OWNER TO tmaxadmin;

--
-- Name: ticket_approvals; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.ticket_approvals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id integer NOT NULL,
    approver_email text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    notes text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    processed_at timestamp without time zone
);


ALTER TABLE public.ticket_approvals OWNER TO tmaxadmin;

--
-- Name: ticket_attachments; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.ticket_attachments (
    id integer NOT NULL,
    ticket_id integer NOT NULL,
    nome_original text NOT NULL,
    nome_arquivo text NOT NULL,
    extensao text NOT NULL,
    mime_type text NOT NULL,
    tamanho integer NOT NULL,
    caminho_arquivo text NOT NULL,
    data_upload timestamp without time zone DEFAULT now() NOT NULL,
    usuario_upload text NOT NULL
);


ALTER TABLE public.ticket_attachments OWNER TO tmaxadmin;

--
-- Name: ticket_attachments_id_seq; Type: SEQUENCE; Schema: public; Owner: tmaxadmin
--

CREATE SEQUENCE public.ticket_attachments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ticket_attachments_id_seq OWNER TO tmaxadmin;

--
-- Name: ticket_attachments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: tmaxadmin
--

ALTER SEQUENCE public.ticket_attachments_id_seq OWNED BY public.ticket_attachments.id;


--
-- Name: ticket_events; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.ticket_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id integer NOT NULL,
    event_type text NOT NULL,
    actor_name text NOT NULL,
    description text NOT NULL,
    previous_value text,
    new_value text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.ticket_events OWNER TO tmaxadmin;

--
-- Name: ticket_fields; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.ticket_fields (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    field_id text NOT NULL,
    label text NOT NULL,
    label_client text,
    type text NOT NULL,
    "default" boolean DEFAULT false NOT NULL,
    visible boolean DEFAULT true NOT NULL,
    agent_req boolean DEFAULT false NOT NULL,
    agent_close boolean DEFAULT false NOT NULL,
    client_see boolean DEFAULT true NOT NULL,
    client_edit boolean DEFAULT true NOT NULL,
    client_req boolean DEFAULT false NOT NULL,
    options text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.ticket_fields OWNER TO tmaxadmin;

--
-- Name: ticket_relationships; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.ticket_relationships (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    source_ticket_id integer NOT NULL,
    target_ticket_id integer NOT NULL,
    type text DEFAULT 'relacionado'::text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.ticket_relationships OWNER TO tmaxadmin;

--
-- Name: tickets; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.tickets (
    id integer NOT NULL,
    contact_id uuid NOT NULL,
    title text NOT NULL,
    cat text,
    prio text NOT NULL,
    "desc" text,
    attachment_name text,
    attachment_size text,
    attachment_data text,
    status text NOT NULL,
    agent_id uuid,
    "group" text,
    origin text DEFAULT 'Portal'::text NOT NULL,
    closed timestamp without time zone,
    resolved timestamp without time zone,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    first_response_deadline timestamp without time zone,
    resolution_deadline timestamp without time zone,
    first_replied_at timestamp without time zone,
    sla_first_response_status text DEFAULT 'pending'::text NOT NULL,
    sla_resolution_status text DEFAULT 'pending'::text NOT NULL,
    sla_paused boolean DEFAULT false NOT NULL,
    sla_paused_at timestamp without time zone,
    sla_first_response_alert_sent boolean DEFAULT false NOT NULL,
    sla_resolution_alert_sent boolean DEFAULT false NOT NULL
);


ALTER TABLE public.tickets OWNER TO tmaxadmin;

--
-- Name: tickets_id_seq; Type: SEQUENCE; Schema: public; Owner: tmaxadmin
--

CREATE SEQUENCE public.tickets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.tickets_id_seq OWNER TO tmaxadmin;

--
-- Name: tickets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: tmaxadmin
--

ALTER SEQUENCE public.tickets_id_seq OWNED BY public.tickets.id;


--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: tmaxadmin
--

CREATE TABLE public.user_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    sid text NOT NULL,
    email text NOT NULL,
    user_type text NOT NULL,
    ip text,
    browser text,
    os text,
    city text,
    last_access timestamp without time zone DEFAULT now() NOT NULL,
    active boolean DEFAULT true NOT NULL
);


ALTER TABLE public.user_sessions OWNER TO tmaxadmin;

--
-- Name: __drizzle_migrations id; Type: DEFAULT; Schema: drizzle; Owner: tmaxadmin
--

ALTER TABLE ONLY drizzle.__drizzle_migrations ALTER COLUMN id SET DEFAULT nextval('drizzle.__drizzle_migrations_id_seq'::regclass);


--
-- Name: ticket_attachments id; Type: DEFAULT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_attachments ALTER COLUMN id SET DEFAULT nextval('public.ticket_attachments_id_seq'::regclass);


--
-- Name: tickets id; Type: DEFAULT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.tickets ALTER COLUMN id SET DEFAULT nextval('public.tickets_id_seq'::regclass);


--
-- Data for Name: __drizzle_migrations; Type: TABLE DATA; Schema: drizzle; Owner: tmaxadmin
--

COPY drizzle.__drizzle_migrations (id, hash, created_at) FROM stdin;
1	03f479b0564b607af44a5f016c7247f0b26cc9846bc0d91ac4e78e2449023791	1783005736378
2	29850a06e76d8f2711bc508718d608b065e7335baf907c16848c8b832ea49fb0	1783015110346
3	e93aacbe3762e4f065875940c2547ecb36ad919ad57d7be3b07d56b47252791f	1783085521024
4	fe6054b2a37043182586112e9d671d2b7204556be2a5bd94afb96bce4b5ed179	1783119482229
5	a5f305839b40c569fb3e8561c1f55a087328516387981aecd22919577de510b5	1783522964644
6	f016b8f573ad6dfb5c0ba1626e94dd0d878179cd5863b258cfbc050aaa1fcb1b	1783660696036
\.


--
-- Data for Name: agents; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.agents (id, name, email, pass, role, "group", company, last_seen, color, active, created_at, updated_at, avatar, companies_permitted, pass_hash) FROM stdin;
7c7ab218-a6d3-4a8e-8da8-e8da6f5c7ce3	Rodrigo Siqueira	rodrigo.siqueira@tmax.com.br	romana2024	admin	TMAX	Tmax Tecnologia	Agora	#f97316	t	2026-07-02 15:46:58.528114	2026-07-02 15:46:58.528114	/uploads/attachments/attach-1784298261734-435149543.jpeg	\N	\N
0ed274e8-c7b8-4890-863a-c13bed836a92	Fabio Trevisiol	fabio.trevisiol@tmax.com.br	onlyfans	admin	TMAX	Tmax Tecnologia	Agora	#10b981	t	2026-07-02 15:46:58.531505	2026-07-02 15:46:58.531505	\N	\N	\N
dec14925-4a08-46fb-8fd8-88e85f2370aa	Daniel Formigari	daniel.formigari@tmax.com.br	86463007	admin	TMAX	Tmax Tecnologia	Agora	#06b6d4	t	2026-07-02 15:46:58.526377	2026-07-02 15:46:58.526377	\N	\N	\N
1965f0a8-aad6-4f49-aa30-d8429d95e9a4	Administrador	admin	admin123	admin	Administradores	Tmax Tecnologia	Agora	#3b82f6	t	2026-07-08 17:24:24.536833	2026-07-08 17:24:24.536833	\N	\N	\N
4a2900c2-737a-4761-8ca3-8ece4dc2ec1c	Rodrigo Siqueira	rodsiqueira93@gmail.com	romana2024	admin	TMAX	Tmax Tecnologia	Agora	#f97316	f	2026-07-08 15:36:44.881957	2026-07-08 15:36:44.881957	\N	\N	\N
4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	Roberta Alonso	roberta@mastersae.com.br	filtros@brasil	agent	MASTERSAE	Filtros Brasil	Agora	#8b5cf6	t	2026-07-08 18:55:32.77091	2026-07-08 18:55:32.77091	\N	Filtros Brasil	\N
e081dd63-f49c-4d8c-9b94-8971c4752359	Liferson Young	liferson@mastersae.com.br	123	agent	MASTERSAE	Filtros Brasil	Agora	#ef4444	t	2026-07-02 15:46:58.534939	2026-07-02 15:46:58.534939	\N	Filtros Brasil	\N
4851d53b-2313-4beb-a24a-f2344b72e814	Andre Luis	andre.costa@tmax.com.br	Biscoito*	admin	TMAX	Tmax Tecnologia	Agora	#8b5cf6	t	2026-07-02 15:46:58.536648	2026-07-02 15:46:58.536648	\N	\N	\N
cd0ccb57-2adb-44c4-a16f-ab2100adfc13	Administrador	admin@localhost	admin123	admin	Administradores	Tmax Tecnologia	Agora	#3b82f6	f	2026-07-08 17:24:24.360076	2026-07-08 17:24:24.360076	\N	\N	\N
\.


--
-- Data for Name: articles; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.articles (id, title, content, category, active, created_at) FROM stdin;
\.


--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.audit_logs (id, responsible_user, action, affected_record, previous_value, new_value, ip, browser, created_at) FROM stdin;
aa3044ef-ba24-4dbb-865f-a48e59063a5e	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-10 05:56:06.861
37684126-a79e-47eb-97e8-9969e644ac58	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-10 15:49:58.059
856cc338-224a-42eb-9b71-ab2c9e95c4fd	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-11 11:38:34.063
059a426e-556e-4c5e-be94-ad87b53f4ca1	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-11 17:09:59.234
276a466f-400f-49af-9668-460ae6fb1f78	fabio.trevisiol@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-13 10:25:40.877
f00e32bd-b738-4166-9210-590ea2da70d8	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 10:25:47.023
ad8a5907-9293-49e8-8289-80fcf55f28f1	beatriz.oliveira@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #29	\N	\N	\N	\N	2026-07-13 10:29:17.306
eaddc03b-b82e-41d0-ad53-d46ea0fa03a1	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 10:45:00.042
f3ad00c4-20fa-449f-8195-c49ccbddc870	luan.cardoso@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-13 11:42:04.858
601432ad-8413-4b19-a755-714a516f1234	luan.cardoso@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-13 11:42:08.558
6efbfafb-92a9-487d-b4f3-bb4f203e8247	luan.cardoso@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #30	\N	\N	\N	\N	2026-07-13 12:19:19.438
813009bd-e6e0-495e-bc6d-f18c14c4f23c	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-13 12:45:31.881
469a4e82-d1c6-4d73-8464-b081f851cf7a	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-13 12:53:55.314
5df51d7a-12aa-49de-b223-62c01d9b980f	daniel.formigari (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 13:29:36.629
a8d16758-c6ec-47cd-95a4-b0be13f30271	daniel.formigari (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 13:29:41.417
d8c282cf-9f58-44f9-ab22-63543528df73	daniel.formigari (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 13:29:42.042
25ee8c7f-e78a-4eac-941e-b1429d42158f	daniel.formigari (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 13:29:42.203
fc310f1e-853b-42a1-8938-73a63a3376c9	daniel.formigari (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 13:29:42.358
89c3edf0-b821-4615-99a7-6c18c2c39c49	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 13:29:50.861
dfa659f8-b714-43fd-93a2-eae5e1ebe530	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 14:05:54.024
8624f9f9-e752-4f2a-8916-100f20e078bd	pedro.dickfeldt@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #31	\N	\N	\N	\N	2026-07-13 14:13:31.913
e535aef2-008a-412e-a1d6-64698e356df8	bianca.nunes@saeki.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-13 14:24:38.64
28954456-0805-4245-986c-cf758832a655	bianca.nunes@saeki.com.br (system-event)	EVENT_TicketCreated	Ticket #32	\N	\N	\N	\N	2026-07-13 14:26:44.651
8e6cdcd7-f342-468f-8845-07fe16cba0d7	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-13 16:22:33.157
09395791-8230-4118-afa3-c21735099229	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 16:31:43.039
a6cde910-ada8-4d28-b3ed-fac1a50f4adc	bianca.nunes@saeki.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-13 16:36:23.355
40614ef6-8a0d-4fc4-b821-b4b395179a1c	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 17:25:33.549
259fba2d-05ee-446f-8469-50299284463d	ana.santos@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-13 17:51:29.526
6b3947b7-5ff9-4baf-8c22-fad61b0590e6	ana.santos@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #33	\N	\N	\N	\N	2026-07-13 17:52:12.923
0ed701a7-6714-4aea-96b3-69fcefd31d49	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-13 18:53:31.221
83e6f6e3-4ea6-475c-8da5-2e93b67db943	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-13 18:54:29.519
4f3ffadc-14b5-4f87-9f2b-f332d414a63a	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-13 20:08:30.099
7f0b2571-5af5-4bea-b602-2c4d4fbe8f49	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-14 09:55:58.129
049f9979-c10a-43c3-8c12-bce1a4e80d88	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-14 11:32:06.526
97eabb74-b2fe-4f1f-aebd-fd94e2518e45	luan.cardoso@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-14 15:15:17.638
ed8fe587-d214-49d9-b30a-8a5a7d85020b	willian.pinheiro@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-14 15:21:40.062
08d14dc1-6706-45ea-acbb-cf125bec3480	luan.cardoso@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #34	\N	\N	\N	\N	2026-07-14 15:37:16.983
1f82fdd2-55dc-4222-a9ae-fb1971f9b704	bianca.nunes@saeki.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-14 16:26:02.133
7b31ada3-724e-4dbc-bc9f-92761664e258	bianca.nunes@saeki.com.br (system-event)	EVENT_TicketCreated	Ticket #35	\N	\N	\N	\N	2026-07-14 16:26:56.823
a334103d-8067-49fc-8662-2a9339079139	bianca.nunes@saeki.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-14 16:55:15.954
97726f37-a411-46ef-9dda-9097c99a70e2	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-14 16:59:06.048
8c5ae1cc-bab7-45bb-ab30-31e7601080ae	rodrigo.mariano@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-14 17:47:18.92
32b669ed-2388-4c43-b293-4c2c5aa9131a	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-14 18:31:15.556
5f4e2241-34fe-4b08-9013-90cd8391ddcb	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-15 10:21:52.333
93038f5a-bd4f-4e8a-8906-7ce28c639eb7	daniel.formigari (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-15 10:52:14.293
865ed6dd-a9da-4233-b8c6-28720e823e62	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-15 10:52:20.786
f7aad638-f764-413e-a88c-4138817cd478	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-15 11:24:07.044
71094a80-eb55-47e1-8c4d-2ae9a08af671	isabela.amaral@saeki.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-15 12:11:06.271
d724f10e-2a99-4869-9957-f2deea4e5ca5	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-15 12:46:14.59
3b4c159c-ca8f-4175-b4ef-062e822378bd	beatriz.oliveira@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #36	\N	\N	\N	\N	2026-07-15 12:59:51.483
fbb62b18-84ab-492a-9fe8-713ea652452f	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-15 13:33:53.877
e21ea8b4-ea02-46a8-9545-0c71769ab835	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-15 18:17:41.013
b1bfa45a-50fb-4f8d-b33f-f3aea9efbf8d	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-15 18:28:42.115
8732059e-eb8f-407a-a03f-2eb1d40bda8f	ana.santos@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-15 18:29:13.871
9fb36c5f-fe29-40e3-b71d-e7d4aa03f140	ana.santos@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #37	\N	\N	\N	\N	2026-07-15 18:30:19.135
d8849e3b-209a-4c20-b763-45dbfceb65b9	andrea.santos@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-15 19:04:31.787
9392ddb3-2493-4d52-92a3-3264f76bb205	willian.pinheiro@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-15 19:06:16.348
e7324f79-a39f-4be4-8377-75d94ac601a8	willian.pinheiro@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #38	\N	\N	\N	\N	2026-07-15 19:08:42.884
2c57cbc3-139b-453c-b342-12b83276842f	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-15 19:10:44.243
90170854-b067-4d7f-a963-c0b3f9332d02	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-15 20:11:42.574
07a370d2-484f-495a-80ef-913df97c4948	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-16 10:02:10.916
ef2701e2-0bfe-4e3c-997c-1376d2d86ad6	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-16 10:08:16.626
0f1f62fa-42ee-4e78-b603-b5542d86a40f	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-16 10:54:23.003
07ffdc4e-88de-4696-9b3c-7e2b8de3b493	andre.silva@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-16 11:17:55.418
ffe8bf4f-ec45-4a9e-9554-9b3c1823c052	andre.silva@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #39	\N	\N	\N	\N	2026-07-16 11:18:39.453
ae01afc8-9a3f-41b9-a6ff-547d8b4ec8bb	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-16 12:19:34.127
3ae13c7d-bcba-44ff-b7cf-e240020c94f8	maria.eduarda@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #40	\N	\N	\N	\N	2026-07-16 14:40:31.56
9ecf6415-d202-4b3c-b0ec-bd19fed52323	rodrigo.mariano@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-16 15:20:37.906
2747dc9e-76a0-48e0-86bf-f5e8905d805a	rodrigo.mariano@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #41	\N	\N	\N	\N	2026-07-16 15:23:12.157
d34b94e4-c73e-4bed-8f33-a1918fd0a329	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-16 16:53:45.556
666ccdf7-90c8-48c7-a58e-79aec2095d3c	daniel.formigari@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-17 11:05:58.28
7b9cc887-9005-4245-a574-1faa43107cea	daniel.formigari@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-17 11:06:08.577
be6ea38e-d0bc-4eca-afab-438b81a53d78	daniel.formigari@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-17 11:06:09.128
4829a706-8ccd-4069-b81f-85c9c5aaff3f	daniel.formigari@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-17 11:06:09.299
53e3f38e-0746-44b1-93e0-b319e8c515b0	daniel.formigari@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-17 11:06:09.433
bd029900-1791-41e3-a961-88c14ee3c468	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-17 11:06:23.709
f8922d1f-db7b-41aa-b672-1e43c7f2f9ea	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-17 11:06:29.317
9b68694a-cbdd-4800-bd92-fe5fb2cc44a6	luan.cardoso@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-17 12:54:29.649
84ba41b1-2b9c-4c63-b771-2d25547387db	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-17 12:55:42.785
92b51ba7-4694-4cb3-bc61-bf14fbd1b1f9	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-17 13:15:51.922
d9047d78-f87f-4551-88ab-43a5ce65b866	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-17 13:48:48.861
73abf7f9-9f05-49d5-b056-b1c574fcc14d	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-17 14:06:05.022
92ecb231-6481-4a1f-a5e3-b61d53cc0c68	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-17 14:51:16.064
e70bed80-c96e-4356-8d8a-82740338fa73	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-17 16:52:35.608
a9acb595-3c9a-4324-9204-32b17ddebd8f	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-17 16:53:14.495
187d5e75-0a0c-4601-8420-9d478dc83e29	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-17 16:56:11.02
d9fe3868-a844-4148-a12f-1906b65caf56	daniel.formigari (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-17 17:22:08.255
cd97d722-92cc-4094-b656-f7be9fd2a19b	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-17 17:22:13.863
e72b970c-1992-43f4-86be-984b469a4d0b	andre.silva@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-17 17:28:46.28
b900a139-0e1b-43b2-98c9-7d1440670c9e	andre.silva@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #42	\N	\N	\N	\N	2026-07-17 17:30:36.11
6c594a8e-87d1-4395-860a-cd38918a0d4f	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-17 18:43:05.526
e8aa95a0-b13f-412b-801e-119fab465f18	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-17 18:55:35.532
0fe09013-57f2-44c1-af50-d7f12647fccf	rodrigo.siqueira@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-17 18:55:37.971
3668e2ee-423c-4596-bc53-3dfe703cc2f5	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-17 18:55:45.418
d93b429d-ec1e-4922-8701-54874e659244	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-20 10:30:23.199
240e3961-f14c-4e80-ad7d-5d8f06eecaeb	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-20 11:00:56.537
c713f426-45b2-4625-9b61-a38666d89e9d	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:06:46.648
19cd6124-a6a8-4cb5-9248-eb6325c77df7	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:06:49.111
5878fbaa-4e46-4431-9f56-365f08af2481	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:06:52.767
7eac49c8-db3b-4825-a3f9-6f0bad33c5a5	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:06:58.324
3ae0a200-b0b8-4930-931d-abab373035ba	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:06:59.563
4e0f494c-8620-48ee-bd6e-b47171aa49e9	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:07:05.472
e1f16863-79fb-43bd-8fbe-1c8ad03626fc	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:07:06.102
1e70e54f-49f9-4ee5-b88c-f9929bed9e76	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:07:06.272
74817d31-cd08-49d0-9b9f-5655900fb910	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:07:06.441
10be4184-206f-4993-b611-7d1f1484fd06	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:07:06.598
7fb06fdf-2478-4eae-9e76-2b22020aac4d	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 11:08:06.529
c8f99aa6-f030-49ea-9acf-c538e33d3e84	sarah.olanda@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #43	\N	\N	\N	\N	2026-07-20 11:14:45.935
f94bc837-2796-4804-834a-ab336cfd5324	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-20 11:39:05.654
1fbf1b79-c743-4e2a-b7fb-80541b523a9a	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-20 11:41:40.89
3df3cd70-cb24-4547-ae97-bae3a0dcb737	sarah.olanda@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 12:07:56.665
45c1599b-f683-475c-9c03-264f80e04459	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-20 12:20:48.707
12b55873-30dc-417a-a1d2-6e0ffabb318f	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-20 12:32:27.434
71841f03-3147-4357-9347-f35f6b0fec6d	arthur.amorim@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 12:42:46.838
45f820f1-4b99-4173-9a85-6cee2734bc52	arthur.amorim@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #44	\N	\N	\N	\N	2026-07-20 12:43:55.895
81d005af-461f-45a6-8cb2-b0cbd7542cb3	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-20 13:03:24.24
7855d02b-45bd-4de8-8631-d8a64a8d3749	maria.eduarda@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #45	\N	\N	\N	\N	2026-07-20 13:49:09.742
2b84f590-d412-4f10-b623-c9726b8f5943	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-20 13:57:48.813
a2a96787-87d0-490e-b5ed-79909fdb2e6e	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-20 14:28:16.498
aac54810-a400-40ea-8ba2-30e8a5a15645	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-20 14:49:47.132
2ef7df9a-3782-4a45-a64d-af51c05a153c	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-20 16:05:48.916
b6273fe7-5f4e-45d9-8072-31bf902050d2	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-20 16:37:59.531
733858e9-8eac-45d5-b16d-6b7d7ef47411	rodrigo.mariano@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 16:45:27.541
817812be-c7d1-42e8-8e20-0d7cba53d09c	rodrigo.mariano@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #46	\N	\N	\N	\N	2026-07-20 16:47:07.025
a3a23c53-e569-4ddc-954a-2e091db0f943	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-20 17:02:02.18
cde14df1-3e44-4cd3-8b06-5c6c1a278369	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-20 17:17:13.275
373f9e84-02b2-4d32-b724-9e242a2bc576	rodrigo.mariano@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 17:22:17.729
ffdab3e4-d945-438e-9848-d4cac40f5187	rodrigo.mariano@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #47	\N	\N	\N	\N	2026-07-20 17:25:57.076
ce40bf47-71de-436d-919a-6550645b3b41	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-20 18:30:26.042
5e2cd660-b527-44c5-8b0b-f146624fc6da	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-20 20:22:41.778
9d4c2d7b-e647-4fb3-ad3d-57621694e8ab	luan.cardoso@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-20 20:40:30.617
0fbdbdef-1268-4cfa-82bb-275de09bbcaf	luan.cardoso@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #48	\N	\N	\N	\N	2026-07-20 20:43:54.331
78cfdcb8-b6d0-400d-83c6-c4182b895782	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-20 20:49:20.734
f081e007-a217-46c7-8bc1-3a5072ac9bf9	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-21 10:32:34.929
8c60ade9-cf07-4204-9214-3c95d8a3c3af	rodrigo.mariano@filtrosbrasil.com (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 10:52:56.274
dfb57fe3-be31-4f6b-97e0-6b85d0a54fe5	rodrigo.mariano@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 10:53:02.871
8e8baf0e-2a07-4a45-b7ed-a217e9c2cdbe	rodrigo.mariano@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #49	\N	\N	\N	\N	2026-07-21 10:54:39.283
200bbbaf-f0b3-4048-a9e9-90edaa889c96	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-21 11:28:43.497
6bc37c57-3330-4096-9464-54386b7927fa	pcp.cosbrasil@cosbrasilcosmetico.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:39:02.198
e422f49d-98dd-4ebb-a7ed-acd934584d27	pcp.cosbrasil@cosbrasilcosmetico.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:40:42.648
d497a31a-f2ea-4bc5-8ee4-e9bff195392c	bianca.nunes@saeki.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:42:17.561
8454bdfb-ce00-4c1b-b963-6a8acc95f5c2	admin (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:50:46.029
0321cb50-0298-4018-bc35-ca612c1586d8	admin (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:50:55.074
bf4ca360-b3b1-45bc-97cf-5c577d48701b	admin@localhos (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:51:02.98
0f80c8fb-b81a-4f32-b0a9-aae189db1ca3	andre.costa@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:52:31.823
206ce8e4-3589-42bc-a8ef-20ec21fec92f	andre.costa@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:52:39.023
438151a9-775f-4ddf-8036-5b29bd1b2553	andre.costa@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:52:46.914
995fd892-14c8-498f-a221-13670f517f13	andre.costa@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:53:21.476
e15a15ac-9a42-4737-b9b7-00a96de200c2	andre.costa@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:53:22.049
0cc14535-28ba-4b71-8cda-bbe273cf6c44	andre.costa@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:53:22.217
d6eb3895-afb7-4f6e-bac0-7011412ec34a	andre.costa@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:53:22.4
8a51b0b4-289c-47e1-a595-600a4e3117e6	andre.costa@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:53:30.258
e0a054f7-6322-44c0-9b97-389f195b0e6d	andre.costa@tmax.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:55:02.461
7815ac8c-1eca-4a54-a8b2-40513dbda45f	pcp.cosbrasil@cosbrasilcosmetico.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 11:58:15.843
1f7f0323-84c6-4783-b032-432aba95dcca	na.santos@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 12:06:11.495
92fb75ea-c522-4825-9844-42d45652aabb	andre.costa@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-21 12:06:30.157
e049d603-f6f5-45bf-bc5d-05b426410fff	ana.santos@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 12:08:32.48
cfc2a044-41db-4f30-892a-1783a7ff7a66	andre.costa@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-21 12:21:33.283
310c5daf-61de-49a3-abe7-e94cc60d1d1e	ana.santos@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 12:59:44.599
c5fcdb6a-1022-4a25-9e04-b2f900c1155d	ana.santos@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #50	\N	\N	\N	\N	2026-07-21 13:00:31.087
e86c757d-4350-4510-a0f1-713fa9409181	pedro.dickfeldt@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #51	\N	\N	\N	\N	2026-07-21 13:10:44.426
d206860f-e97f-48bc-bb63-a8e16bcd9fd6	rodrigo.mariano@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 13:17:03.485
501dc404-3490-4e6a-b681-502bba40cc61	rodrigo.mariano@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #52	\N	\N	\N	\N	2026-07-21 13:20:46.655
8d8c42a6-80ac-4c36-9460-89ad5e93fa9f	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-21 13:37:22.686
542d1f4d-3d48-4f2a-9721-b8f4d4f96e55	pedro.dickfeldt@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 13:37:30.576
38d20622-b5b6-4765-bb10-ebe59469568e	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-21 14:12:31.866
863dbb64-d77f-43b3-9f76-80a28620dcfd	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-21 14:19:32.279
ad0067d6-3eed-4e2d-8c83-d4b0af7e4ed2	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-21 14:29:41.635
7f9cb103-3bac-4e58-9831-5eab9b0f1565	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-21 14:51:46.245
ed857a0e-08db-4017-a8f2-d31aba2f8b9e	ana.santos@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 15:02:07.257
98d35f6d-a526-4e51-8754-9c36f13df8d0	ana.santos@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #53	\N	\N	\N	\N	2026-07-21 15:02:39.344
fe0366c8-fe6a-43b3-9c72-cb322823228b	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-21 15:50:41.643
ec12a9e1-f29e-49b4-95d1-8d0ce8965409	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-21 16:25:22.863
6aa09d6e-b835-4617-b73d-de4ac07701cf	jessica.serafina@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 17:35:39.045
a2871e29-ad68-4634-8d08-31afe39c046b	jessica.serafina@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #54	\N	\N	\N	\N	2026-07-21 17:37:09.538
ed1fa524-a506-44df-b83b-57a7fb7cd00e	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-21 18:19:32.173
a9c807b3-2567-4045-af89-f5b581832b9e	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-21 18:46:28.561
5f46e910-c3ae-4e4d-94c6-6bf040c1a65e	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-21 19:15:49.837
49937dc4-ed36-470d-96c3-b96c51e03f14	pedro.niza@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #55	\N	\N	\N	\N	2026-07-21 19:32:22.628
625f1335-945c-4ea3-b209-dc207ce2663c	luan.cardoso@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-21 20:25:21.992
101753e3-6001-4b52-9873-62bbdd0ea94b	luan.cardoso@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #56	\N	\N	\N	\N	2026-07-21 20:32:20.557
1fec3674-807b-4ec2-a032-21c76ef4edc6	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-22 10:57:50.541
cd410b65-9424-49be-8a6b-bbc4d13618ad	daniel.formigari@tmax.com.br (system-event)	EVENT_TicketCreated	Ticket #57	\N	\N	\N	\N	2026-07-22 11:30:59.812
f24a5d8d-2d4e-4dad-a584-d08f24941506	daniel.formigari@tmax.com.br (system-event)	EVENT_TicketCreated	Ticket #58	\N	\N	\N	\N	2026-07-22 11:31:36.517
2ef5b1c8-b1fa-4309-932a-fe033dab2ded	daniel.formigari@tmax.com.br (system-event)	EVENT_TicketCreated	Ticket #59	\N	\N	\N	\N	2026-07-22 11:33:34.041
8ec564b2-5806-4ae1-970e-8e46b39ddd0b	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-22 11:55:09.675
3ab013ac-b9e1-4a64-964e-0c38f067fba0	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-22 12:39:08.438
9ae986a6-124e-45a3-8c71-158987f92b1e	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-22 12:39:31.859
e4736b3b-d960-4645-9fff-dc1bfbe52af6	fabio.trevisiol@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-22 13:08:24.688
803cddfc-c7d7-4ca5-8c38-336a28a2ae91	luan.cardoso@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-22 13:13:30.305
ef5909ca-642b-4578-bcb2-a1b40544f138	daniel.formigari@tmax.com.br (system-event)	EVENT_TicketCreated	Ticket #60	\N	\N	\N	\N	2026-07-22 13:40:05.574
bb735e27-fb1a-4fcb-85c5-cc26624cc190	andrea.santos@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #61	\N	\N	\N	\N	2026-07-22 13:56:04.668
3226269f-d94e-4296-bd98-abcd3fb61dcb	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-22 13:59:03.335
df1cec55-63f2-447b-876e-05c655fb79d4	daniel.formigari@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-22 14:18:05.849
5b7f325f-f05b-4718-b102-347b9b623cea	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-22 14:24:09.407
98ac5daf-f907-4958-9584-c6aa506fb395	rodrigo.siqueira@tmax.com.br (agent)	LOGIN_AGENT	\N	\N	\N	\N	\N	2026-07-22 15:21:08.003
764b9927-6166-4e56-9c0d-937379cb6b49	iza.garcia@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-22 15:23:14.95
3f991891-e5be-43b5-bc86-8a98ae31da5e	iza.garcia@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #62	\N	\N	\N	\N	2026-07-22 15:24:45.59
a4fb0754-5639-482d-be66-1d75a68d23ed	unknown (unknown)	Logout automático por inatividade	\N	\N	\N	\N	\N	2026-07-22 16:48:04.397
06fab4d6-234e-4cdd-9c72-6b37a002c200	rafael.toledo@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-22 16:54:22.528
482adb35-4464-4e6d-8626-9484a322b9e8	rafael.toledo@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #63	\N	\N	\N	\N	2026-07-22 17:01:35.945
410bfce6-9353-4b05-bb3a-a77de3aead00	andre.silva@filtrosbrasil.com.br (user)	LOGIN_CLIENT	\N	\N	\N	\N	\N	2026-07-22 17:29:22.091
412db305-bb6b-4a99-a12a-4966d1c419a8	andre.silva@filtrosbrasil.com.br (system-event)	EVENT_TicketCreated	Ticket #64	\N	\N	\N	\N	2026-07-22 17:34:01.614
\.


--
-- Data for Name: brand; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.brand (id, name, initials, color, phone, image, portal_name, portal_initials, portal_color, portal_image, login_name, active, created_at, updated_at) FROM stdin;
5fafcc29-73ee-47aa-a026-f318fc4830c6	Tmax Ticket - Portal	T	#f97316	(11) 4034-2059	data:image/png;base64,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	HelpDesk - Tmax Tecnologia	T	#f97316	data:image/png;base64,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	HelpDesk - Tmax Tecnologia	t	2026-07-02 15:46:58.551719	2026-07-02 15:46:58.551719
\.


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.categories (id, name, active, created_at, updated_at) FROM stdin;
94d6c05f-728d-4484-8418-db0777535c74	Problemas com ToTvs / Ticket	t	2026-07-02 15:46:58.409197	2026-07-02 15:46:58.409197
3a4b033b-ab0d-4e5b-b7fa-7ce442e82913	Criação de usuário/TOTVS	t	2026-07-02 15:46:58.410327	2026-07-02 15:46:58.410327
35909d4d-ed9b-43eb-8cf2-2813a9b6dc1f	Power BI/Problema	t	2026-07-02 15:46:58.411271	2026-07-02 15:46:58.411271
58271dc0-3cc0-46b2-bcf0-420fad90fd1e	Instalação de Aplicativo/Software	t	2026-07-02 15:46:58.412216	2026-07-02 15:46:58.412216
9ddbbaed-0ae9-441c-9a0c-6bc7e9c36baa	Solicitação de Compra/Periféricos/Computador	t	2026-07-02 15:46:58.413242	2026-07-02 15:46:58.413242
ff79a42a-57b0-4763-bb0f-430746f9b625	Problema com a Internet	t	2026-07-02 15:46:58.414261	2026-07-02 15:46:58.414261
dcae5e37-dccd-4860-a70b-fb8d1139cbe5	E-mails/Problema	t	2026-07-02 15:46:58.415166	2026-07-02 15:46:58.415166
383a5e57-d9b0-4415-a1e5-7af112d4b68d	Liberação de acesso/pasta	t	2026-07-02 15:46:58.416167	2026-07-02 15:46:58.416167
c84460f2-b549-47f6-af20-2cc4ecc2e466	Manutenção de Maquina/Configuração	t	2026-07-02 15:46:58.417235	2026-07-02 15:46:58.417235
66fed975-842f-4a5c-9990-5de7dbe449ea	Impressoras e Scanners	t	2026-07-02 15:46:58.418216	2026-07-02 15:46:58.418216
908be610-2fba-4877-b3b8-83fba71c6854	Computador Lento/Travando	t	2026-07-02 15:46:58.419131	2026-07-02 15:46:58.419131
5b0f2c7d-f2f3-425a-aa93-8941ae277ef8	Problema com a VPN	t	2026-07-02 15:46:58.420137	2026-07-02 15:46:58.420137
ea521d09-19cf-47bb-89eb-999a4d1978b9	Telefonia e Ramais	t	2026-07-02 15:46:58.421107	2026-07-02 15:46:58.421107
67e89a94-76f5-4e45-b641-b8ccf5306835	Problema com Site	t	2026-07-02 15:46:58.422077	2026-07-02 15:46:58.422077
\.


--
-- Data for Name: categories_by_company; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.categories_by_company (id, company, category, active, created_at, updated_at) FROM stdin;
7ddb3627-68cc-4a0d-a6e0-11f9711be05b	Cosbrasil	Instalação de Aplicativo/Software	t	2026-07-22 17:19:24.678312	2026-07-22 17:19:24.678312
fa03f725-6ec9-416e-a3fe-302bd86633f9	Filtros Brasil	Impressoras e Scanners	t	2026-07-22 17:19:24.68353	2026-07-22 17:19:24.68353
a209c808-dd86-4465-b724-8dea9b15b224	Filtros Brasil	Computador Lento/Travando	t	2026-07-22 17:19:24.684603	2026-07-22 17:19:24.684603
50d45be8-96f2-42a5-876a-db638bd6dc2e	Filtros Brasil	Problema com a VPN	t	2026-07-22 17:19:24.685616	2026-07-22 17:19:24.685616
3ea27fdc-d6b7-47a2-b660-0fc073ed3940	Filtros Brasil	Telefonia e Ramais	t	2026-07-22 17:19:24.686587	2026-07-22 17:19:24.686587
cdb2c79f-2f7a-4ac8-820a-c80a5878ab9c	Filtros Brasil	Problema com Site	t	2026-07-22 17:19:24.687543	2026-07-22 17:19:24.687543
28aee349-6b1c-480e-ae75-d5fe896beb7c	Filtros Brasil	Problemas com ToTvs / Ticket	t	2026-07-22 17:19:24.688514	2026-07-22 17:19:24.688514
ab040167-6134-4070-bfed-e270819c9b41	Filtros Brasil	Criação de usuário/TOTVS	t	2026-07-22 17:19:24.689468	2026-07-22 17:19:24.689468
7dcc4462-f306-4e24-bdd2-dab557999e14	Filtros Brasil	Power BI/Problema	t	2026-07-22 17:19:24.690424	2026-07-22 17:19:24.690424
1a159b53-7643-4163-8d0b-a44396063ace	Filtros Brasil	Instalação de Aplicativo/Software	t	2026-07-22 17:19:24.691385	2026-07-22 17:19:24.691385
f62d3242-0bf2-47c5-ae02-e0bd02f4cbec	Filtros Brasil	Solicitação de Compra/Periféricos/Computador	t	2026-07-22 17:19:24.692524	2026-07-22 17:19:24.692524
71a7815d-7d22-41e1-ad33-ccf1e95552c5	Filtros Brasil	Problema com a Internet	t	2026-07-22 17:19:24.693526	2026-07-22 17:19:24.693526
1bb7356e-a818-4665-8006-889c038cc205	Filtros Brasil	E-mails/Problema	t	2026-07-22 17:19:24.694505	2026-07-22 17:19:24.694505
d125eaf2-6678-410c-95c0-c350cb1a2d98	77 Infra	Telefonia e Ramais	t	2026-07-08 19:14:13.15174	2026-07-08 19:14:13.15174
b42baf0d-e2f4-4e76-a361-0c2c1702c064	77 Infra	Problema com Site	t	2026-07-08 19:14:13.152809	2026-07-08 19:14:13.152809
680c83e1-ff9e-4382-8c29-e852dce36f83	77 Infra	Problemas com ToTvs / Ticket	t	2026-07-08 19:14:13.153789	2026-07-08 19:14:13.153789
cb352101-d152-43e8-b159-cdd186e7566a	77 Infra	Criação de usuário/TOTVS	t	2026-07-08 19:14:13.154757	2026-07-08 19:14:13.154757
2acd2f84-af85-48a4-95ef-c456273144ae	77 Infra	Power BI/Problema	t	2026-07-08 19:14:13.155679	2026-07-08 19:14:13.155679
6d386d39-a8cc-4811-8dd1-70606d230b65	77 Infra	Instalação de Aplicativo/Software	t	2026-07-08 19:14:13.156612	2026-07-08 19:14:13.156612
2e973b36-5fce-424f-8c01-3bc5a214b1d3	77 Infra	Solicitação de Compra/Periféricos/Computador	t	2026-07-08 19:14:13.157601	2026-07-08 19:14:13.157601
64b1ad67-a77d-4b9d-b579-999183edab06	77 Infra	Problema com a Internet	t	2026-07-08 19:14:13.158583	2026-07-08 19:14:13.158583
79f614e2-427d-46bd-b66d-61973235c9df	77 Infra	E-mails/Problema	t	2026-07-08 19:14:13.159557	2026-07-08 19:14:13.159557
4b4b6d5c-aab6-4542-bff3-50a5a7181d39	77 Infra	Liberação de acesso/pasta	t	2026-07-08 19:14:13.160624	2026-07-08 19:14:13.160624
bfa54f0a-b3da-4e9e-92c3-9e6f4915d677	77 Infra	Manutenção de Maquina/Configuração	t	2026-07-08 19:14:13.161621	2026-07-08 19:14:13.161621
30f7a374-b5a7-49ab-8e5f-7487a1763c95	77 Infra	Impressoras e Scanners	t	2026-07-08 19:14:13.162608	2026-07-08 19:14:13.162608
9927a8a5-cac8-46b9-8355-d80fb6c9dfe3	77 Infra	Computador Lento/Travando	t	2026-07-08 19:14:13.163517	2026-07-08 19:14:13.163517
fb6d607a-4629-4f1b-be27-ee90639613c5	77 Infra	Problema com a VPN	t	2026-07-08 19:14:13.164514	2026-07-08 19:14:13.164514
4ffb1658-53d4-4760-94a4-e322b90587a0	Modular Telecom	Impressoras e Scanners	t	2026-07-08 19:14:13.166684	2026-07-08 19:14:13.166684
4eb1f64a-85f2-409e-9292-df72c9e790cb	Modular Telecom	Computador Lento/Travando	t	2026-07-08 19:14:13.167694	2026-07-08 19:14:13.167694
c2e51d1d-106b-4346-a106-35d0de67f4b4	Modular Telecom	Problema com a VPN	t	2026-07-08 19:14:13.168656	2026-07-08 19:14:13.168656
d30cf2e5-c555-48e4-8091-27620bcda78c	Modular Telecom	Telefonia e Ramais	t	2026-07-08 19:14:13.169631	2026-07-08 19:14:13.169631
4c67235f-a98f-4ddf-9128-cd5364e6dfb6	Modular Telecom	Problema com Site	t	2026-07-08 19:14:13.170606	2026-07-08 19:14:13.170606
c3ef3b84-abdf-4bcd-a18b-8b57efcee8b4	Modular Telecom	Problemas com ToTvs / Ticket	t	2026-07-08 19:14:13.171585	2026-07-08 19:14:13.171585
8d750cb3-e2b0-4c3d-b67b-563b1ff95faa	Modular Telecom	Criação de usuário/TOTVS	t	2026-07-08 19:14:13.17255	2026-07-08 19:14:13.17255
71d9e22b-5cc0-4073-8da7-649ba2baa7cb	Modular Telecom	Power BI/Problema	t	2026-07-08 19:14:13.173543	2026-07-08 19:14:13.173543
0ba23c1e-782d-4032-89ff-4f794729c199	Modular Telecom	Instalação de Aplicativo/Software	t	2026-07-08 19:14:13.174568	2026-07-08 19:14:13.174568
080be367-1645-4334-88da-e622f7503a20	Modular Telecom	Solicitação de Compra/Periféricos/Computador	t	2026-07-08 19:14:13.175574	2026-07-08 19:14:13.175574
2dbafc77-4904-4ba9-8d40-d0d952b1f373	Modular Telecom	Problema com a Internet	t	2026-07-08 19:14:13.176536	2026-07-08 19:14:13.176536
89fc3da6-b658-4134-83ac-2fcec685247b	Modular Telecom	E-mails/Problema	t	2026-07-08 19:14:13.177533	2026-07-08 19:14:13.177533
a6555eb7-4ff4-49d7-85e4-c3045b3f8f59	Modular Telecom	Liberação de acesso/pasta	t	2026-07-08 19:14:13.178538	2026-07-08 19:14:13.178538
97909a93-89cd-42e7-ae28-7d3982e3bbe4	Modular Telecom	Manutenção de Maquina/Configuração	t	2026-07-08 19:14:13.179509	2026-07-08 19:14:13.179509
b4968f7e-997b-4ccf-a79a-0e21ba705683	Filtros Brasil	Liberação de acesso/pasta	t	2026-07-22 17:19:24.695464	2026-07-22 17:19:24.695464
dd5bd514-7a62-4bc5-8415-9508bf968c55	Filtros Brasil	Manutenção de Maquina/Configuração	t	2026-07-22 17:19:24.696424	2026-07-22 17:19:24.696424
2c717d5f-d1fd-4710-a003-5959c791a45a	CosBrasil	Instalação de Aplicativo/Software	t	2026-07-22 17:19:24.713608	2026-07-22 17:19:24.713608
80be3d3e-fe7e-477a-9439-2939d2b72df1	1º Tabelião	Problema com Site	t	2026-07-22 17:19:24.717683	2026-07-22 17:19:24.717683
89140c78-74db-48c1-97f9-0b0dcf029c3e	1º Tabelião	Problema com a Internet	t	2026-07-22 17:19:24.718693	2026-07-22 17:19:24.718693
27aed977-8426-4b59-9e9f-aa518049b949	1º Tabelião	Computador Lento/Travando	t	2026-07-22 17:19:24.719658	2026-07-22 17:19:24.719658
d42c0343-868a-4b2d-b433-ba9d20a97351	1º Tabelião	Problema com a VPN	t	2026-07-22 17:19:24.720598	2026-07-22 17:19:24.720598
a0ee13bb-dfce-46d6-9676-b62743c33d71	1º Tabelião	Telefonia e Ramais	t	2026-07-22 17:19:24.721543	2026-07-22 17:19:24.721543
8de998ce-259a-43e2-a8dd-4c8d0ab5d878	1º Tabelião	Problemas com ToTvs / Ticket	t	2026-07-22 17:19:24.722492	2026-07-22 17:19:24.722492
f49847ee-e88c-449e-9f9e-a4df8e4b6a6d	1º Tabelião	Criação de usuário/TOTVS	t	2026-07-22 17:19:24.723447	2026-07-22 17:19:24.723447
b6db9b6e-f046-4a16-8e06-5be219a21713	1º Tabelião	Power BI/Problema	t	2026-07-22 17:19:24.724419	2026-07-22 17:19:24.724419
93c68db9-a7ef-4248-83d3-bac4999507e3	1º Tabelião	Instalação de Aplicativo/Software	t	2026-07-22 17:19:24.725462	2026-07-22 17:19:24.725462
93560eca-4c79-4252-af30-e52fb5039126	1º Tabelião	Solicitação de Compra/Periféricos/Computador	t	2026-07-22 17:19:24.726492	2026-07-22 17:19:24.726492
7d89ca5f-5582-48c6-b792-59a758a671f6	1º Tabelião	E-mails/Problema	t	2026-07-22 17:19:24.727592	2026-07-22 17:19:24.727592
d15366b9-b7e9-400e-a373-a87efc7ed8a6	1º Tabelião	Liberação de acesso/pasta	t	2026-07-22 17:19:24.728574	2026-07-22 17:19:24.728574
a03800a4-ef5d-4ffb-b2b9-9b20dfea2c7e	1º Tabelião	Manutenção de Maquina/Configuração	t	2026-07-22 17:19:24.729525	2026-07-22 17:19:24.729525
aff3954c-325f-4491-b730-728e4510a6c7	1º Tabelião	Impressoras e Scanners	t	2026-07-22 17:19:24.730475	2026-07-22 17:19:24.730475
b7b36c36-d527-4026-9fad-1c2a45665a46	Saeki	Problema com Site	t	2026-07-22 17:19:24.747272	2026-07-22 17:19:24.747272
20b60ca5-3114-43ab-ae24-76b02be373a2	Saeki	Impressoras e Scanners	t	2026-07-22 17:19:24.754327	2026-07-22 17:19:24.754327
b38b4b01-323d-4ff4-8411-a6f47e550274	Saeki	Computador Lento/Travando	t	2026-07-22 17:19:24.755519	2026-07-22 17:19:24.755519
2389649d-a5b0-4ddd-98b2-807edf77fb2c	Saeki	Problema com a VPN	t	2026-07-22 17:19:24.756534	2026-07-22 17:19:24.756534
82c878e0-42dc-41a7-b4da-fcaef941ff88	Saeki	Telefonia e Ramais	t	2026-07-22 17:19:24.757505	2026-07-22 17:19:24.757505
9385cbcc-d688-4715-bd88-71ce8b25a7d9	Saeki	Problemas com ToTvs / Ticket	t	2026-07-22 17:19:24.75846	2026-07-22 17:19:24.75846
bd68eed3-e4d0-4a0d-9be3-aeca482397d8	Saeki	Criação de usuário/TOTVS	t	2026-07-22 17:19:24.759474	2026-07-22 17:19:24.759474
995dde17-ded4-4839-b19d-3ae79777f20d	Saeki	Power BI/Problema	t	2026-07-22 17:19:24.760429	2026-07-22 17:19:24.760429
1dec291b-f347-4f4b-a65f-18fac3a52e76	Saeki	Instalação de Aplicativo/Software	t	2026-07-22 17:19:24.761384	2026-07-22 17:19:24.761384
85c32a14-8dc7-4b4b-bae3-b21bf1b8efd6	Saeki	Solicitação de Compra/Periféricos/Computador	t	2026-07-22 17:19:24.762402	2026-07-22 17:19:24.762402
7b3a2fd9-9746-42cc-99af-719cdb81ac4c	Saeki	Problema com a Internet	t	2026-07-22 17:19:24.763503	2026-07-22 17:19:24.763503
0d26b9f0-fa90-457a-947a-8cad2795ca6c	Saeki	E-mails/Problema	t	2026-07-22 17:19:24.764552	2026-07-22 17:19:24.764552
e8f26ca2-c8ed-42d3-a04b-2f93824d590f	Saeki	Liberação de acesso/pasta	t	2026-07-22 17:19:24.765533	2026-07-22 17:19:24.765533
ad64a218-5268-415a-8f12-4ed5798a351b	Saeki	Manutenção de Maquina/Configuração	t	2026-07-22 17:19:24.766488	2026-07-22 17:19:24.766488
d808587c-5215-4caa-ac13-3433618475a9	Tmax Tecnologia	Problemas com ToTvs / Ticket	t	2026-07-22 17:19:24.783269	2026-07-22 17:19:24.783269
ca174751-6552-428f-8ff5-1d52d91b2513	Tmax Tecnologia	Criação de usuário/TOTVS	t	2026-07-22 17:19:24.784269	2026-07-22 17:19:24.784269
23cd8327-6dba-47df-b153-879623936a8b	Tmax Tecnologia	Power BI/Problema	t	2026-07-22 17:19:24.785249	2026-07-22 17:19:24.785249
bb8cab8f-72d1-48c6-ba45-2d3a3bc06a20	Tmax Tecnologia	Instalação de Aplicativo/Software	t	2026-07-22 17:19:24.786131	2026-07-22 17:19:24.786131
8332c0ab-5050-4f1e-a770-bbc9fad0aecf	Tmax Tecnologia	Problema com a Internet	t	2026-07-22 17:19:24.787082	2026-07-22 17:19:24.787082
aa164654-8899-4773-a73f-8d2da6638798	Tmax Tecnologia	E-mails/Problema	t	2026-07-22 17:19:24.788028	2026-07-22 17:19:24.788028
\.


--
-- Data for Name: companies; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.companies (id, name, active, created_at, updated_at) FROM stdin;
4f8a1966-5ac7-4396-b82d-34fe5cce71c2	Filtros Brasil	t	2026-07-08 18:52:25.366583	2026-07-08 18:52:25.366583
0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	Saeki	t	2026-07-08 18:52:25.368341	2026-07-08 18:52:25.368341
746ca8d1-7903-4568-b0e3-eb93ab10a101	CosBrasil	t	2026-07-08 18:52:25.372014	2026-07-08 18:52:25.372014
f1183529-e060-4065-a26e-8adbb68b5ae1	Sperandio	t	2026-07-08 18:52:25.370217	2026-07-08 18:52:25.370217
ab6b1cc1-2036-471b-84a2-a33132b117af	1º Tabelião	t	2026-07-08 18:52:25.373703	2026-07-08 18:52:25.373703
8ce964fe-6de1-4b06-95cd-21e65244f79b	Tmax Tecnologia	t	2026-07-10 22:38:46.612033	2026-07-10 22:38:46.612033
6c989811-ebc0-4b0a-b19c-15563ce0df40	Cosbrasil	t	2026-07-10 22:38:46.617746	2026-07-10 22:38:46.617746
\.


--
-- Data for Name: company_categories; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.company_categories (id, company_id, category_id, created_at) FROM stdin;
47c6405d-6213-47d5-aa76-38cea84a8165	6c989811-ebc0-4b0a-b19c-15563ce0df40	58271dc0-3cc0-46b2-bcf0-420fad90fd1e	2026-07-10 22:38:46.660299
225b36e3-eef4-4e27-b37e-cdf327c07a93	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	66fed975-842f-4a5c-9990-5de7dbe449ea	2026-07-22 17:19:24.698447
081dcbe9-097c-4a05-8dff-5d3d491d68be	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	908be610-2fba-4877-b3b8-83fba71c6854	2026-07-22 17:19:24.699585
f0fab481-d0bf-491d-913e-9fd425a00cc0	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	5b0f2c7d-f2f3-425a-aa93-8941ae277ef8	2026-07-22 17:19:24.700635
9106828f-bcfc-4440-b303-cff70c50855e	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	ea521d09-19cf-47bb-89eb-999a4d1978b9	2026-07-22 17:19:24.701707
1355e735-4e78-43df-b64e-d450b48d71ab	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	67e89a94-76f5-4e45-b641-b8ccf5306835	2026-07-22 17:19:24.702799
1caae59e-264e-49f0-af15-c8798493451f	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	94d6c05f-728d-4484-8418-db0777535c74	2026-07-22 17:19:24.703922
733c1ec8-fe9e-4e2e-8c52-b9e94002039a	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	3a4b033b-ab0d-4e5b-b7fa-7ce442e82913	2026-07-22 17:19:24.704926
758db784-88ec-42ae-b4c4-819bca90fc0f	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	35909d4d-ed9b-43eb-8cf2-2813a9b6dc1f	2026-07-22 17:19:24.705825
05dce415-35b8-4209-8c61-56e3a0a85023	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	58271dc0-3cc0-46b2-bcf0-420fad90fd1e	2026-07-22 17:19:24.70677
0fd36f49-1155-45d4-9bdf-236b83e72ad3	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	9ddbbaed-0ae9-441c-9a0c-6bc7e9c36baa	2026-07-22 17:19:24.7077
4901ad30-f667-4619-9055-b79e664344c2	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	ff79a42a-57b0-4763-bb0f-430746f9b625	2026-07-22 17:19:24.708663
0a735935-3d28-4660-b022-42deb9b805f2	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	dcae5e37-dccd-4860-a70b-fb8d1139cbe5	2026-07-22 17:19:24.709688
827ecb32-0957-4708-b4f1-48b03630d7fe	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	383a5e57-d9b0-4415-a1e5-7af112d4b68d	2026-07-22 17:19:24.710616
d73e6ed6-e078-4bba-b20c-b50b47664d84	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	c84460f2-b549-47f6-af20-2cc4ecc2e466	2026-07-22 17:19:24.711554
204dac71-6442-488c-acb4-403df5524949	746ca8d1-7903-4568-b0e3-eb93ab10a101	58271dc0-3cc0-46b2-bcf0-420fad90fd1e	2026-07-22 17:19:24.715561
cbe82d10-3eeb-4157-b5ad-697134381a9d	ab6b1cc1-2036-471b-84a2-a33132b117af	67e89a94-76f5-4e45-b641-b8ccf5306835	2026-07-22 17:19:24.732548
8458bd7f-da9c-4c31-9227-d8e90233c000	ab6b1cc1-2036-471b-84a2-a33132b117af	ff79a42a-57b0-4763-bb0f-430746f9b625	2026-07-22 17:19:24.733585
a839aa7e-b0f3-463d-8d81-ba8e3859415c	ab6b1cc1-2036-471b-84a2-a33132b117af	908be610-2fba-4877-b3b8-83fba71c6854	2026-07-22 17:19:24.734577
11443206-a3ff-4833-89b6-2a71b8d39036	ab6b1cc1-2036-471b-84a2-a33132b117af	5b0f2c7d-f2f3-425a-aa93-8941ae277ef8	2026-07-22 17:19:24.735557
8904c285-32b1-4467-98fa-8d38fd897ddb	ab6b1cc1-2036-471b-84a2-a33132b117af	ea521d09-19cf-47bb-89eb-999a4d1978b9	2026-07-22 17:19:24.736512
c68a7960-6b14-4a04-ae35-ec41224009d8	ab6b1cc1-2036-471b-84a2-a33132b117af	94d6c05f-728d-4484-8418-db0777535c74	2026-07-22 17:19:24.737474
38e5e3d1-10d9-4f45-95a3-2ffd5edb56c2	ab6b1cc1-2036-471b-84a2-a33132b117af	3a4b033b-ab0d-4e5b-b7fa-7ce442e82913	2026-07-22 17:19:24.738427
7819c602-c877-4050-90c3-cb21081d8946	ab6b1cc1-2036-471b-84a2-a33132b117af	35909d4d-ed9b-43eb-8cf2-2813a9b6dc1f	2026-07-22 17:19:24.739371
730b0ef8-5638-4652-b187-d8a42b71b4ee	ab6b1cc1-2036-471b-84a2-a33132b117af	58271dc0-3cc0-46b2-bcf0-420fad90fd1e	2026-07-22 17:19:24.740324
1c78fb50-acd8-46a8-a006-5728113e16f7	ab6b1cc1-2036-471b-84a2-a33132b117af	9ddbbaed-0ae9-441c-9a0c-6bc7e9c36baa	2026-07-22 17:19:24.741229
7dd398e2-822a-46c1-b4cd-5087ec846c04	ab6b1cc1-2036-471b-84a2-a33132b117af	dcae5e37-dccd-4860-a70b-fb8d1139cbe5	2026-07-22 17:19:24.742257
1e6b1f80-fa83-4446-8bd4-0ada79c41fd5	ab6b1cc1-2036-471b-84a2-a33132b117af	383a5e57-d9b0-4415-a1e5-7af112d4b68d	2026-07-22 17:19:24.743225
bd5eadc5-89a6-46d2-8387-35faaa99156d	ab6b1cc1-2036-471b-84a2-a33132b117af	c84460f2-b549-47f6-af20-2cc4ecc2e466	2026-07-22 17:19:24.744166
12981d5b-6148-4de3-9184-42c9b790cda4	ab6b1cc1-2036-471b-84a2-a33132b117af	66fed975-842f-4a5c-9990-5de7dbe449ea	2026-07-22 17:19:24.745119
85a1fb52-5b7c-404e-bc52-768a32e00187	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	67e89a94-76f5-4e45-b641-b8ccf5306835	2026-07-22 17:19:24.768599
6f178241-af2f-45bb-a30c-d051f2713f59	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	66fed975-842f-4a5c-9990-5de7dbe449ea	2026-07-22 17:19:24.769609
84e4d201-fa8e-459e-a02e-f43a1f44cceb	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	908be610-2fba-4877-b3b8-83fba71c6854	2026-07-22 17:19:24.770554
1e965b31-668d-45ba-ab63-331a3382e0de	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	5b0f2c7d-f2f3-425a-aa93-8941ae277ef8	2026-07-22 17:19:24.771576
53169c81-e5c3-4232-a14e-837202a53cb9	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	ea521d09-19cf-47bb-89eb-999a4d1978b9	2026-07-22 17:19:24.772509
e6a6420e-af5c-4368-b896-9c2a60de3d4b	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	94d6c05f-728d-4484-8418-db0777535c74	2026-07-22 17:19:24.773496
8f95392c-5194-4839-9f35-36b24a9ab0d6	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	3a4b033b-ab0d-4e5b-b7fa-7ce442e82913	2026-07-22 17:19:24.774476
abb9cb1c-4e3e-4a35-9476-511fc8a1c021	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	35909d4d-ed9b-43eb-8cf2-2813a9b6dc1f	2026-07-22 17:19:24.775424
e02f19bd-9b42-470c-b2d6-308b3d443d12	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	58271dc0-3cc0-46b2-bcf0-420fad90fd1e	2026-07-22 17:19:24.77638
21e979be-19f5-4bfc-a748-43c86768f17e	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	9ddbbaed-0ae9-441c-9a0c-6bc7e9c36baa	2026-07-22 17:19:24.777331
4a5ade0e-c09f-4131-b3ca-dab8ea56fb1b	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	ff79a42a-57b0-4763-bb0f-430746f9b625	2026-07-22 17:19:24.778267
4d66e74a-bd59-4dce-9d43-bb0dfd1e39e0	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	dcae5e37-dccd-4860-a70b-fb8d1139cbe5	2026-07-22 17:19:24.779229
f4f1163f-348a-430a-8abf-8f35a05d77ce	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	383a5e57-d9b0-4415-a1e5-7af112d4b68d	2026-07-22 17:19:24.780183
f0de326d-3e25-4718-b267-cbeb14dc5f43	0d5bd0a2-4f80-4ca6-87ac-7032ea50ccbb	c84460f2-b549-47f6-af20-2cc4ecc2e466	2026-07-22 17:19:24.781211
3232545f-fdde-4efc-baba-b00630025c3f	8ce964fe-6de1-4b06-95cd-21e65244f79b	94d6c05f-728d-4484-8418-db0777535c74	2026-07-22 17:19:24.790003
6684bf8d-64cf-4c61-b9a1-ccbe1b8ca59e	8ce964fe-6de1-4b06-95cd-21e65244f79b	3a4b033b-ab0d-4e5b-b7fa-7ce442e82913	2026-07-22 17:19:24.791049
38613e9a-2774-4f1b-9344-453c5935efee	8ce964fe-6de1-4b06-95cd-21e65244f79b	35909d4d-ed9b-43eb-8cf2-2813a9b6dc1f	2026-07-22 17:19:24.79203
2566c8a5-a1a9-4735-95ea-72ab1ceec3e7	8ce964fe-6de1-4b06-95cd-21e65244f79b	58271dc0-3cc0-46b2-bcf0-420fad90fd1e	2026-07-22 17:19:24.792962
017a3ee0-10df-4326-84b1-31b3c733d2e4	8ce964fe-6de1-4b06-95cd-21e65244f79b	ff79a42a-57b0-4763-bb0f-430746f9b625	2026-07-22 17:19:24.793919
255de818-6282-4025-86f7-89f4ebcefffa	8ce964fe-6de1-4b06-95cd-21e65244f79b	dcae5e37-dccd-4860-a70b-fb8d1139cbe5	2026-07-22 17:19:24.794979
\.


--
-- Data for Name: contacts; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.contacts (id, name, title, company, email, phone, pass, color, active, created_at, updated_at, avatar, pass_hash) FROM stdin;
0365d11b-fead-4b8c-837b-b80e561a410a	Maria Santos	\N	Filtros Brasil	maria.santos@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.874157	2026-07-02 18:07:49.874157	\N	\N
c2a90618-6a24-4b16-be39-127a9691b8b2	Gabriel Figueredo de Souza	\N	Filtros Brasil	gabriel.souza@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.817462	2026-07-02 18:07:49.817462	\N	\N
443ea084-5fd7-45e0-b786-5e6bd1738984	Ivana Oliveira	\N	Filtros Brasil	ivana.oliveira@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.828898	2026-07-02 18:07:49.828898	\N	\N
f09dc849-4b1a-4ef0-8454-7d9c8c736428	Giovanna Lima e Silva	\N	Saeki	giovanna.silva@saeki.com.br	\N	Fb@102030	#10b981	t	2026-07-02 19:06:41.737952	2026-07-02 19:06:41.737952	\N	\N
9ccaaae3-2d3b-4b77-af15-a334c6d01a22	Maria Eduarda	\N	Filtros Brasil	maria.eduarda@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.871678	2026-07-02 18:07:49.871678	\N	\N
81d0f6c6-377e-4ad4-a453-0604ad087739	Nathan Martins	\N	Filtros Brasil	nathan.martins@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.893114	2026-07-02 18:07:49.893114	\N	\N
0a942617-ab3a-49c9-89e7-31339bbdf48f	Jorge Saeki	\N	Saeki	jorge.saeki@saeki.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 19:06:41.743396	2026-07-02 19:06:41.743396	\N	\N
2d8777f2-9308-49b9-abf4-e5266fc8ff89	Rafael Toledo	\N	Filtros Brasil	rafael.toledo@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.920915	2026-07-02 18:07:49.920915	\N	\N
661f9212-3684-446c-bfc5-cdaacba4e99d	Isabela Amaral	\N	Saeki	isabela.amaral@saeki.com.br	\N	Marcio@1503	#f97316	t	2026-07-02 19:06:41.741601	2026-07-02 19:06:41.741601	\N	\N
e19e4f8f-5248-4407-a706-1fcdc8deb202	Matheus Trevine	\N	Filtros Brasil	matheus.trevine@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.882404	2026-07-02 18:07:49.882404	\N	\N
1c8be3bb-9086-44fd-843b-32b541ad201b	Leonardo Gonçalves	\N	Filtros Brasil	leonardo.goncalves@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.857429	2026-07-02 18:07:49.857429	\N	\N
88770167-0c7e-45eb-b878-2c059f208f52	Karina Tsuji	\N	Saeki	karina.tsuji@saeki.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 19:06:41.745203	2026-07-02 19:06:41.745203	\N	\N
2ed1c182-cb35-4007-b184-92a716fc28dc	Silva Michelle	\N	Saeki	m.silva@saeki.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 19:06:41.759755	2026-07-02 19:06:41.759755	\N	\N
d4b4560d-6a4c-42e5-986d-0b0bc8e92823	Flávia Tanaka	\N	Saeki	flavia.tanaka@saeki.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 19:06:41.736074	2026-07-02 19:06:41.736074	\N	\N
3505dfa5-7007-43e2-95c6-af71f1a3b7ca	OppShop	\N	Filtros Brasil	waldo.flores@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.895933	2026-07-02 18:07:49.895933	\N	\N
a0c0ba66-dcbd-4200-80b9-1578b690c0a5	Marinalva Vaz	\N	Filtros Brasil	marinalva.vaz@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.878268	2026-07-02 18:07:49.878268	\N	\N
90825c18-4fa4-4077-8aaa-e5205e4d9e28	Gabriela Goulo	\N	Filtros Brasil	gabriela.goulo@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.81977	2026-07-02 18:07:49.81977	\N	\N
1548e321-712e-44b0-9365-e097685bce6a	Compras | FB	\N	Filtros Brasil	compras.fb@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.773145	2026-07-02 18:07:49.773145	\N	\N
7c97d968-f40f-4a0a-8190-4debf79fd969	Luiz Henrique	\N	Filtros Brasil	luiz.henrique@filtrosbrasil.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-02 18:07:49.865361	2026-07-02 18:07:49.865361	\N	\N
59b8b5b5-31e7-4760-b30d-3c589a96791a	Raul Contreras	\N	Saeki	raul.contreras@saeki.com.br	\N	***	#f59e0b	t	2026-07-02 19:06:41.754397	2026-07-02 19:06:41.754397	\N	\N
7a73e343-3746-433d-8dd5-5c36f5e66b4e	Veronica Mendes	\N	Filtros Brasil	veronica.mendes@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.946011	2026-07-02 18:07:49.946011	\N	\N
85d56cec-b076-4187-b59a-d40baac5d8ad	Daniel Ribeiro	\N	Saeki	daniel.ribeiro@saeki.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 19:06:41.73422	2026-07-02 19:06:41.73422	\N	\N
51f06d80-4770-4649-81c8-242a24f4e65f	Bruna Gimenes	\N	Saeki	bruna.gimenes@saeki.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 19:06:41.73031	2026-07-02 19:06:41.73031	\N	\N
a68dd69d-8d4d-43d6-a2ad-223cfbe92095	Renata Vernalha	\N	Filtros Brasil	renata.vernalha@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.930081	2026-07-02 18:07:49.930081	\N	\N
e2704684-acee-4e1e-9dbc-54f635b6b962	Vendas | FB	\N	Filtros Brasil	vendas@filtrosbrasil.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-02 18:07:49.944769	2026-07-02 18:07:49.944769	\N	\N
83e91da8-bec9-4585-bc3a-74274bdf1651	Ana Carolina	x	CosBrasil	pesquisa.desenvolvimento2@cosbrasilcosmetico.com.br	\N	Fb@102030	#f97316	t	2026-07-03 04:57:53.759587	2026-07-03 04:57:53.759587	\N	\N
073fdffa-b09d-4d06-a89d-75c6c6163a38	Francisco	x	CosBrasil	francisco@cosbrasilcosmetico.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 04:57:53.774655	2026-07-03 04:57:53.774655	\N	\N
a6e4a2fd-82a7-468e-9b33-6ab5885aa4df	Recebimento	x	CosBrasil	recebimento@cosbrasilcosmetico.com.br	\N	Fb@102030	#06b6d4	t	2026-07-03 04:57:53.791018	2026-07-03 04:57:53.791018	\N	\N
71b3d3f3-3444-4343-af03-4df1b492bc50	Recepção	\N	Sperandio	recepcao@sperandioafc.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 19:06:30.989216	2026-07-02 19:06:30.989216	\N	\N
1dd38240-8b95-4447-8fb4-90b52d29b00b	Recebimento | FB	\N	Filtros Brasil	recebimento@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.925171	2026-07-02 18:07:49.925171	\N	\N
d85a6ea2-8172-4131-9ecb-14abb241bdcc	Recrutamento | FB	\N	Filtros Brasil	recrutamento@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.927113	2026-07-02 18:07:49.927113	\N	\N
5d931dd4-02c2-4470-84e5-729ace82cade	Maria Vitoria	\N	Sperandio	maria.vitoria@sperandioafc.com.br	\N	Fb@102030	#10b981	t	2026-07-02 19:06:30.986946	2026-07-02 19:06:30.986946	\N	\N
4b696b68-0932-404c-9dff-2f3e3ea6e737	Gustavo Hirata	\N	Saeki	gustavo.hirata@saeki.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 19:06:41.739795	2026-07-02 19:06:41.739795	\N	\N
c0591f00-05ff-43da-bb2d-b2d6c0b12a43	Recepção	\N	Saeki	recepcao@saeki.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 19:06:41.756187	2026-07-02 19:06:41.756187	\N	\N
bcf6c1ac-223e-47d0-87bb-43372669d691	Sintel	\N	Filtros Brasil	sintel@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.938319	2026-07-02 18:07:49.938319	\N	\N
548a7dc3-2853-4c64-bda1-ad9ef1f611d7	Aya Nishiguchi	\N	Saeki	aya.nishiguchi@saeki.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 19:06:41.726374	2026-07-02 19:06:41.726374	\N	\N
2b1446fd-ae75-4180-97ff-8e091b01c4db	Daniel Silva	\N	Filtros Brasil	daniel.silva@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.784578	2026-07-02 18:07:49.784578	\N	\N
3a79c8b7-fd2a-4c24-abc5-4f453550f7fa	Cinthia Prado	\N	Filtros Brasil	cinthia.prado@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.767547	2026-07-02 18:07:49.767547	\N	\N
c3f5fad3-351f-42be-a83b-8a9b4f688ec2	Pedro Dickfeldt	\N	Filtros Brasil	pedro.dickfeldt@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.903123	2026-07-02 18:07:49.903123	\N	\N
83b51f34-89e5-4662-b341-c6e4f22ff160	Camilla Coutinho	\N	Filtros Brasil	camilla.coutinho@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.763672	2026-07-02 18:07:49.763672	\N	\N
6ace3ff3-7a06-4337-9765-937a168e3258	OppShop | FB	\N	Filtros Brasil	oppshop@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.898995	2026-07-02 18:07:49.898995	\N	\N
1532c3d5-96c4-4edc-8040-77aef67c36bb	Cristiane Porto	\N	Filtros Brasil	cristiane.porto@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.778999	2026-07-02 18:07:49.778999	\N	\N
bd0335dd-5103-46a3-bf20-033fdcf36f1c	Delvanio Alves	\N	Filtros Brasil	delvanio.alves@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.786402	2026-07-02 18:07:49.786402	\N	\N
74136e4a-346a-4e17-a916-fb6d2b201407	Ana Claudia Barbosa	\N	Filtros Brasil	ana.barbosa@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.727216	2026-07-02 18:07:49.727216	\N	\N
47ce7908-a3ed-47ea-a4d2-4152ed75ed44	Daniel Gagliardi	\N	Filtros Brasil	daniel.gagliardi@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.782755	2026-07-02 18:07:49.782755	\N	\N
f3aad676-96d5-4236-bda0-1e4856be9152	Dienes Resende Damasceno	\N	Filtros Brasil	dienes.damasceno@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.789937	2026-07-02 18:07:49.789937	\N	\N
531529a6-723a-4bb8-998b-8db550636b4e	Elaine Ferreira	\N	Filtros Brasil	elaine.ferreira@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.794732	2026-07-02 18:07:49.794732	\N	\N
2ed4cf3b-173c-4d80-b361-90d3694f92a6	Eder Bonifacio	\N	Filtros Brasil	eder.bonifacio@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.791507	2026-07-02 18:07:49.791507	\N	\N
2e12c2bd-eaa3-4b13-bd8d-f7cc22d600b7	Luan Cardoso	\N	Filtros Brasil	luan.cardoso@filtrosbrasil.com.br	\N	Silva9535@	#f97316	t	2026-07-02 18:07:49.861504	2026-07-02 18:07:49.861504	\N	\N
2b367837-2054-417c-9f85-bcfb1ec03b19	Carlindo Ferreira da Silva	\N	Filtros Brasil	carlindo.silva@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.765562	2026-07-02 18:07:49.765562	\N	\N
7caf0106-989c-4f09-a3f8-3f4abd253d33	Diego	x	CosBrasil	diego@cosbrasilcosmetico.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 04:57:53.770275	2026-07-03 04:57:53.770275	\N	\N
3dbffc61-7b2b-4177-ac30-216040dd06be	Apontamentos	x	CosBrasil	apontamentos@cosbrasilcosmetico.com.br	\N	Fb@102030	#06b6d4	t	2026-07-03 04:57:53.76175	2026-07-03 04:57:53.76175	\N	\N
abde8839-cf59-44c8-978c-903ec750ac94	Anderson Ribeiro	\N	Filtros Brasil	anderson.ribeiro@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.732308	2026-07-02 18:07:49.732308	\N	\N
57f3d28d-f837-4eab-a8d9-42d4605f8b5a	Fabio	\N	1º Tabelião	fabio@1tabeliaobraganca.com.br	\N	Fb@102030	#06b6d4	t	2026-07-03 14:47:47.533769	2026-07-03 14:47:47.533769	\N	\N
9aebdeb4-c099-4e21-86d5-71db765af571	Otávio	x	CosBrasil	otavio@cosbrasilcosmetico.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 04:57:53.782982	2026-07-03 04:57:53.782982	\N	\N
35f57f0d-3763-4d83-b894-c8a07146c519	Gabriel marques	\N	1º Tabelião	gabriel.marques@1tabeliaobraganca.com.br	\N	Fb@102030	#ec4899	t	2026-07-03 14:47:47.53907	2026-07-03 14:47:47.53907	\N	\N
e3daf950-294f-4593-b9cd-8dc0f664e69d	Gabriel Bueno	\N	1º Tabelião	gabriel.bueno@1tabeliaobraganca.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-03 14:47:47.537478	2026-07-03 14:47:47.537478	\N	\N
dcd9c5b5-9c5f-4f81-ac8e-74b776e70eb7	Edmilson	\N	1º Tabelião	edmilson@1tabeliaobraganca.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-03 14:47:47.531662	2026-07-03 14:47:47.531662	\N	\N
6063a967-b261-4a71-86ba-fc3514b0b25b	BI Operações	\N	Filtros Brasil	bi.operacoes@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.752117	2026-07-02 18:07:49.752117	\N	\N
43df9cd2-fe34-45e1-b97d-e2832f7a4b46	Área de Descanso	\N	Filtros Brasil	AreadeDescanso@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.740067	2026-07-02 18:07:49.740067	\N	\N
ecdc5646-3992-4704-b34c-01d742aa469c	Wellington Cardoso	x	CosBrasil	manutencao@cosbrasilcosmetico.com.br	\N	Fb@102030	#ec4899	t	2026-07-03 04:57:53.801535	2026-07-03 04:57:53.801535	\N	\N
4e0cf69a-ffbd-45fe-b607-36cc38df3c03	Darlan	\N	1º Tabelião	darlan@1tabeliaobraganca.com.br	\N	Fb@102030	#ef4444	t	2026-07-03 14:47:47.527579	2026-07-03 14:47:47.527579	\N	\N
698633bd-8b1a-414a-8917-98df61b80481	Sala de Reunião	x	CosBrasil	salareuniao@cosbrasilcosmetico.com.br	\N	Fb@102030	#f97316	t	2026-07-03 04:57:53.79521	2026-07-03 04:57:53.79521	\N	\N
1045f61d-4802-4cd6-8efc-32c2e984c4b8	Marketing | FB	\N	Filtros Brasil	marketing@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.880262	2026-07-02 18:07:49.880262	\N	\N
56987b14-9df0-4a41-abb0-93d336ca3b45	Portaria Filtros Brasil	\N	Filtros Brasil	portaria.fb@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.907255	2026-07-02 18:07:49.907255	\N	\N
e679f2c7-84dc-4c3d-a121-f4e9ca3c37d5	Giovanna Paixão	\N	Filtros Brasil	giovanna.paixao@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.824646	2026-07-02 18:07:49.824646	\N	\N
9572b481-4420-4a2e-8be0-992ebbc36b2c	Bruno Rocha	\N	Filtros Brasil	bruno.rocha@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.76185	2026-07-02 18:07:49.76185	\N	\N
104ddc71-b2c6-48da-a4b6-a6718497b2e9	Kaylhandra Costa	\N	Filtros Brasil	kaylhandra.costa@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.847234	2026-07-02 18:07:49.847234	\N	\N
1658658b-65d4-4f0f-b4e8-5faf692b601a	Leticia	\N	1º Tabelião	leticia@1tabeliaobraganca.com.br	\N	Fb@102030	#06b6d4	t	2026-07-03 14:47:47.54864	2026-07-03 14:47:47.54864	\N	\N
2107549a-425b-4986-8add-da07e2d53cdc	Sarah Olanda	\N	Filtros Brasil	sarah.olanda@filtrosbrasil.com.br	\N	Filtros@2026	#ef4444	t	2026-07-02 18:07:49.936099	2026-07-02 18:07:49.936099	\N	\N
de4e478b-a653-4218-aa26-34c1894d4546	expedicao itatiba	\N	Filtros Brasil	expedicao.itatiba@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.79989	2026-07-02 18:07:49.79989	\N	\N
26f2b108-bdc9-45cd-bc45-758204cafb12	Matheus Vasconcellos	\N	Filtros Brasil	matheus.vasconcellos@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.884521	2026-07-02 18:07:49.884521	\N	\N
1de41944-acf1-4531-a882-b2b0af82e041	Sarah Almeida	\N	Filtros Brasil	sarah.almeida@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.935005	2026-07-02 18:07:49.935005	\N	\N
502c26c9-6ac7-45a4-a76b-293f2c5d321a	Fabiano Melo	\N	Filtros Brasil	fabiano.melo@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.801583	2026-07-02 18:07:49.801583	\N	\N
03cd5691-ff36-4f99-8e21-49a8e989f0cd	Gabrielli Bueno	\N	Filtros Brasil	gabrielli.bueno@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.822124	2026-07-02 18:07:49.822124	\N	\N
b1b64637-edfa-4ecf-bfe4-009cb0e7a3e2	Diego	\N	1º Tabelião	diego@1tabeliaobraganca.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 14:47:47.529592	2026-07-03 14:47:47.529592	\N	\N
4efd896d-e26e-444c-9f54-10b4a7c31e5b	Paula Oliveira	\N	Filtros Brasil	paula.oliveira@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.901137	2026-07-02 18:07:49.901137	\N	\N
4587c230-9229-4191-bbca-44c5f4b17d23	Almoxarifado FB	\N	Filtros Brasil	Almoxarifado.fb@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.724524	2026-07-02 18:07:49.724524	\N	\N
58f26774-179c-4d5c-963c-e566489339c8	Marina Tanaka	\N	Saeki	marina.tanaka@saeki.com.br	\N	Yuka*8410	#3b82f6	t	2026-07-02 19:06:41.750699	2026-07-02 19:06:41.750699	\N	\N
263ddf16-a3e9-451a-9e9b-0571eba01ee8	Fabio Trevisiol	\N	Filtros Brasil	fabio.trevisiol_tmax.com.br#EXT#@filtrosbrasil.onmicrosoft.com	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.803343	2026-07-02 18:07:49.803343	\N	\N
a39e60f4-784b-4409-ac83-48abaec2d8fa	Bruna Fusel	\N	Filtros Brasil	bruna.fusel@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.759968	2026-07-02 18:07:49.759968	\N	\N
3e69e26e-5323-4a8a-b560-3fbc3fbd2cc4	Almoxarifado Filtros Brasil	Almoxarifado	Filtros Brasil	almoxarifado@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-03 10:38:26.35878	2026-07-03 10:38:26.35878	\N	\N
02a9d160-3672-4cb0-bdf8-f15dd5353899	Maria Souza	\N	Filtros Brasil	maria.souza@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.876252	2026-07-02 18:07:49.876252	\N	\N
3684820a-0b9c-4e27-ad73-d091f2891356	Raquel Galli	\N	Filtros Brasil	raquel.galli@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.923062	2026-07-02 18:07:49.923062	\N	\N
b57b8220-1d85-4ec9-bd42-aa18eb8bbc15	Marcelo Toledo	\N	Filtros Brasil	marcelo.bm@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.869316	2026-07-02 18:07:49.869316	\N	\N
88fd4ac6-136d-4390-9509-e1c3f9a0744e	Claudia Almeida	\N	Filtros Brasil	claudia.almeida@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.769355	2026-07-02 18:07:49.769355	\N	\N
3c452cab-3c46-44e9-85f1-0b27e4e11dc0	DP | Sperandio AFC	\N	Sperandio	dp@sperandioafc.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-02 19:06:30.978318	2026-07-02 19:06:30.978318	\N	\N
5acf8932-8729-48b5-8488-84ddc9bac571	Qualidade	x	CosBrasil	qualidade@cosbrasilcosmetico.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 04:57:53.787077	2026-07-03 04:57:53.787077	\N	\N
61f14490-5175-46bb-a6df-d0227fb301f3	Gisele	\N	1º Tabelião	gisele@1tabeliaobraganca.com.br	\N	Fb@102030	#f59e0b	t	2026-07-03 14:47:47.542202	2026-07-03 14:47:47.542202	\N	\N
90ad1d37-aadc-450b-8b2f-ac8b9ac4099d	Bianca Nunes da Silva	\N	Saeki	bianca.nunes@saeki.com.br	\N	Bianca	#8b5cf6	t	2026-07-02 19:06:41.728389	2026-07-02 19:06:41.728389	\N	\N
d4bca182-30c0-4b6d-8799-8c6013827d82	Arthur  Amorim	\N	Filtros Brasil	arthur.amorim@filtrosbrasil.com.br	\N	fb@102030	#06b6d4	t	2026-07-02 18:07:49.742324	2026-07-02 18:07:49.742324	\N	\N
57e54994-ff43-4a1b-a591-6e1e6289ce88	Expedição CD	\N	Filtros Brasil	expedicao.cd@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.79819	2026-07-02 18:07:49.79819	\N	\N
b18ac04b-bb23-4c19-a4ce-1c684e3aeeb5	Alexandra Melo	x	CosBrasil	garantia@cosbrasilcosmetico.com.br	\N	Fb@102030	#f59e0b	t	2026-07-03 04:57:53.757241	2026-07-03 04:57:53.757241	\N	\N
1aa76ed9-a183-49c3-b364-49ca9f7146cb	Jessica Serafina	\N	Filtros Brasil	jessica.serafina@filtrosbrasil.com.br	\N	Fb102030!	#06b6d4	t	2026-07-02 18:07:49.834798	2026-07-02 18:07:49.834798	\N	\N
0c5cdb11-70a9-452d-90af-e5a13cabfe9d	Gustavo assis	\N	1º Tabelião	gustavo.assis@1tabeliaobraganca.com.br	\N	Fb@102030	#ec4899	t	2026-07-03 14:47:47.543762	2026-07-03 14:47:47.543762	\N	\N
3a85071d-163f-4498-947d-92c9ff0e0e0c	Rafaela Souza	x	CosBrasil	pesquisa.desenvolvimento@cosbrasilcosmetico.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 04:57:53.78905	2026-07-03 04:57:53.78905	\N	\N
2a2b6818-3091-43ec-bd1a-df6b5aafae6c	Marcelo	\N	1º Tabelião	marcelo@1tabeliaobraganca.com.br	\N	Fb@102030	#f59e0b	t	2026-07-03 14:47:47.550274	2026-07-03 14:47:47.550274	\N	\N
9dca16ac-278b-4744-b54b-0ca0afbbfd21	Pedro Niza	\N	Filtros Brasil	pedro.niza@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.905116	2026-07-02 18:07:49.905116	\N	\N
8b51d146-fe11-4415-88b2-13e08a30e2ac	Silvania Costa	\N	Saeki	silvania.costa@saeki.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-02 19:06:41.761484	2026-07-02 19:06:41.761484	\N	\N
20796c92-64a8-4996-85eb-81382ff5f67e	Juliana Bortolozo	\N	Filtros Brasil	juliana.bortolozo@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.845267	2026-07-02 18:07:49.845267	\N	\N
2bc73c8a-38a2-4997-86f3-459a13f6c006	Barbara	\N	1º Tabelião	barbara@1tabeliaobraganca.com.br	\N	Fb@102030	#f97316	t	2026-07-03 14:47:47.521008	2026-07-03 14:47:47.521008	\N	\N
f1c711ce-1822-40a2-becf-6cac54f64341	Atendimento	x	CosBrasil	atendimento02@cosbrasilcosmetico.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 04:57:53.763786	2026-07-03 04:57:53.763786	\N	\N
78c496a1-1ba2-4dee-b255-202f4fd25848	Francisco	\N	1º Tabelião	francisco@1tabeliaobraganca.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 14:47:47.535797	2026-07-03 14:47:47.535797	\N	\N
108dff22-c70e-4ba6-be40-cd8e0fa77b15	Adriana.kawassaki	\N	Saeki	adriana.kawassaki@saeki.com.br	_	***	#06b6d4	t	2026-07-08 14:02:04.265231	2026-07-08 14:02:04.265231	\N	\N
7d8db2a1-3df4-4521-afa8-235d2dd107f9	Expedição	x	CosBrasil	expedicao@cosbrasilcosmetico.com.br	\N	Fb@102030	#f59e0b	t	2026-07-08 11:59:48.771576	2026-07-08 11:59:48.771576	\N	\N
3d8fb4a1-0abb-4352-b0cc-2e0e64e78f00	Lilian Firmino	\N	Sperandio	lilian@sperandioafc.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 19:06:30.980563	2026-07-02 19:06:30.980563	\N	\N
89a67c93-ab19-4c1b-8bb9-9ccc5d3f638a	Adriana Botelho	\N	Filtros Brasil	adriana.botelho@filtrosbrasil.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-02 18:07:49.716619	2026-07-02 18:07:49.716619	\N	\N
a682da49-178e-4ee2-98c1-6a8d46ad1faf	Controle	x	CosBrasil	controle@cosbrasilcosmetico.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 04:57:53.767952	2026-07-03 04:57:53.767952	\N	\N
f08ead76-0c66-4980-8145-e058333df3b9	BI Logistica	\N	Filtros Brasil	bi.logistica@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.750859	2026-07-02 18:07:49.750859	\N	\N
a1ca7d5c-c916-47e8-889d-f242e6a808c2	Andrea Santos	\N	Filtros Brasil	andrea.santos@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.737719	2026-07-02 18:07:49.737719	\N	\N
f13e2f1b-5b84-4898-b65f-551ae8c5bbfc	Fernanda Bolsanelli Bernardes	\N	Filtros Brasil	fernanda.bolsanelli@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.810466	2026-07-02 18:07:49.810466	\N	\N
8d2db2d8-87f3-4c15-b7c2-e90390c23533	Caroline Godoy	\N	Sperandio	carol@sperandioafc.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 19:06:30.976034	2026-07-02 19:06:30.976034	\N	\N
c69711d1-f0f2-4d0c-97c6-f17847c9bcfb	Beatriz de Oliveira Moreira	\N	Filtros Brasil	beatriz.oliveira@filtrosbrasil.com.br	\N	FB@102030	#ef4444	t	2026-07-02 18:07:49.744447	2026-07-02 18:07:49.744447	\N	\N
44027db7-2ebf-435c-a00e-d08976948f92	BI Financeiro	\N	Filtros Brasil	bi.financeiro@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.748806	2026-07-02 18:07:49.748806	\N	\N
68080ca1-ebec-4db9-b2a3-e242b1f5f4a7	Margarete	x	CosBrasil	margarete@cosbrasilcosmetico.com.br	\N	Fb@102030	#ef4444	t	2026-07-03 04:57:53.780935	2026-07-03 04:57:53.780935	\N	\N
7ce6d3b8-58b6-4f6b-aaba-fdb16cd588d9	Leonardo Almeida	\N	Filtros Brasil	leonardo.almeida@filtrosbrasil.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-02 18:07:49.855325	2026-07-02 18:07:49.855325	\N	\N
eed694f6-24a9-4fa4-8dad-d5ac9fa39208	Juliana Aronne	\N	Filtros Brasil	juliana.aronne@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.843203	2026-07-02 18:07:49.843203	\N	\N
7506d6c4-b31a-4717-af1f-7cc3b40592ad	Jaqueline	\N	1º Tabelião	jaqueline@1tabeliaobraganca.com.br	\N	Fb@102030	#ec4899	t	2026-07-03 14:47:47.545379	2026-07-03 14:47:47.545379	\N	\N
cb630844-fc3e-4b9d-b05e-7ef791422858	Logística | FB	\N	Filtros Brasil	logisticafb@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.859502	2026-07-02 18:07:49.859502	\N	\N
949c3460-282d-462b-b2eb-cadc03a361ea	Laudos | FB	\N	Filtros Brasil	laudos@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.851213	2026-07-02 18:07:49.851213	\N	\N
1f473d0e-35e6-4e22-a287-389e4fe427eb	Power BI	\N	Filtros Brasil	bi@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.90919	2026-07-02 18:07:49.90919	\N	\N
766698fd-f4ed-4105-acfb-39583175da8f	Power BI teste	\N	Filtros Brasil	powerbiteste@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.911272	2026-07-02 18:07:49.911272	\N	\N
b26a33a5-2e0b-4627-89f2-bc42962771f7	Jailton Mota	\N	Filtros Brasil	jailton.mota@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.832829	2026-07-02 18:07:49.832829	\N	\N
f30568a5-8ff2-408b-9a6e-1d7256b41cf7	Manutenção | FB	\N	Filtros Brasil	manutencao@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.867325	2026-07-02 18:07:49.867325	\N	\N
8d8154e1-3f1e-4862-a907-700f6a0e1f13	Laira Candido	\N	Filtros Brasil	laira.candido@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.849217	2026-07-02 18:07:49.849217	\N	\N
ca0bd0b7-957f-4c37-9cbe-769ade0e4578	Iza Garcia	\N	Filtros Brasil	iza.garcia@filtrosbrasil.com.br	\N	102030	#06b6d4	t	2026-07-02 18:07:49.83089	2026-07-02 18:07:49.83089	\N	\N
5b649266-01a2-4bd8-8f63-12797ca78481	RH	x	CosBrasil	rh@cosbrasilcosmetico.com.br	\N	Fb@102030	#ec4899	t	2026-07-03 04:57:53.793006	2026-07-03 04:57:53.793006	\N	\N
6b18a3a4-381d-4e3d-8853-a9ed2da8bd42	Denis Galli	\N	Filtros Brasil	denis.galli@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.788231	2026-07-02 18:07:49.788231	\N	\N
02280353-8cbc-4c81-bde3-93fbe8d93837	Atendimento Cosbrasil	x	CosBrasil	atendimento03@cosbrasilcosmetico.com.br	\N	Fb@102030	#ef4444	t	2026-07-03 04:57:53.765867	2026-07-03 04:57:53.765867	\N	\N
90e11b6f-eb73-49e1-acb4-e900bcd2754b	PRODUÇÃO	x	CosBrasil	producao@cosbrasilcosmetico.com.br	\N	Fb@102030	#f59e0b	t	2026-07-03 04:57:53.785045	2026-07-03 04:57:53.785045	\N	\N
9f6aad7f-80d2-4459-866c-a515a46868b3	Leandro  Moraes | Tmax Tecnologia	\N	Filtros Brasil	leandro.moraes@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.853218	2026-07-02 18:07:49.853218	\N	\N
d6456bf6-dc65-4444-a2c9-84d7f20e9c60	BI Comercial	\N	Filtros Brasil	bi.comercial@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.74662	2026-07-02 18:07:49.74662	\N	\N
9f64a00d-5337-402e-b4ed-68a68d9a29eb	Silvana Lima	\N	Filtros Brasil	silvana.lima@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.937205	2026-07-02 18:07:49.937205	\N	\N
7bb515d0-71ba-4b1f-b676-8aa28af9453b	Josué Silva	\N	Filtros Brasil	josue.silva@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.838753	2026-07-02 18:07:49.838753	\N	\N
8ca56877-bd21-4bcd-843b-1cf4fef69b86	Bianca Nogueira	\N	Filtros Brasil	bianca.nogueira@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.754083	2026-07-02 18:07:49.754083	\N	\N
259c0402-0351-436c-87af-6e09b9594c6b	Afonso Pagotto	\N	Filtros Brasil	afonso.pagotto@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.71952	2026-07-02 18:07:49.71952	\N	\N
7070c836-fdf5-4737-a6fb-d0dfdd1946d5	Brenda Censi	\N	Filtros Brasil	brenda.censi@filtrosbrasil.com.br	\N	090801	#3b82f6	t	2026-07-02 18:07:49.758068	2026-07-02 18:07:49.758068	\N	\N
94912afb-e2ed-479f-b2cd-6d99c02772ab	Contato | FB	\N	Filtros Brasil	contato@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.776814	2026-07-02 18:07:49.776814	\N	\N
dcc10bac-f40f-4eff-b9cd-2ac70796b4ab	Financeiro02 Cosbrasil	x	CosBrasil	financeiro02@cosbrasilcosmetico.com.br	\N	Fb@102030	#10b981	t	2026-07-03 04:57:53.77257	2026-07-03 04:57:53.77257	\N	\N
5fd59ce6-6774-465d-ae92-1dac15b743f4	Faturamento | CD	\N	Filtros Brasil	faturamentocd@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.80508	2026-07-02 18:07:49.80508	\N	\N
3fc046cd-fad8-4e27-b7d2-b2138281c9d8	Compras | CD	\N	Filtros Brasil	compras.cd@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.771226	2026-07-02 18:07:49.771226	\N	\N
a9cb67e4-0b61-40bd-8b65-27fc85d9c92b	TI Filtros	\N	Filtros Brasil	ti@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.940981	2026-07-02 18:07:49.940981	\N	\N
e33c950c-1aad-421c-9d8f-4b4453f49aa4	Robson Costa	\N	Saeki	robson.costa@saeki.com.br	\N	Fb@102030	#f97316	t	2026-07-02 19:06:41.758009	2026-07-02 19:06:41.758009	\N	\N
099f7ed2-0737-4a5e-94ff-907bff7b2992	Karina	\N	1º Tabelião	karina@1tabeliaobraganca.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 14:47:47.547076	2026-07-03 14:47:47.547076	\N	\N
d0e255db-4018-4ee3-bea2-a6a3f843353a	Daniel Formigari | Tmax Tecnologia	\N	Filtros Brasil	daniel.formigari_tmax.com.br#EXT#@filtrosbrasil.onmicrosoft.com	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.780858	2026-07-02 18:07:49.780858	\N	\N
900e7195-1bbc-4f7b-a512-dd0c6eac1631	Gabriel Pinheiro	\N	1º Tabelião	gabriel.pinheiro@1tabeliaobraganca.com.br	\N	Fb@102030	#10b981	t	2026-07-03 14:47:47.540619	2026-07-03 14:47:47.540619	\N	\N
3ec235e7-b271-404e-a547-e77f96805017	André Gomes	\N	Filtros Brasil	andre.silva@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.735253	2026-07-02 18:07:49.735253	\N	$2b$12$jQRfv8oIJ47MSldalxD8LOWJM/KP7PW1bJIfjn5oKE2IMc4AIThFu
e41d9121-413f-404d-a53f-0319ee2cc135	Refeitorio	\N	Filtros Brasil	Refeitorio@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.928624	2026-07-02 18:07:49.928624	\N	\N
9f9e1620-5833-40f5-b188-0eaa14942e0e	Victor Bertes de  Souza	\N	Filtros Brasil	victor.bertes@filtrosbrasil.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 18:07:49.947162	2026-07-02 18:07:49.947162	\N	\N
49f89331-7d13-482f-b715-58495d05fbd2	Tiffany	\N	1º Tabelião	tiffany@1tabeliaobraganca.com.br	\N	Fb@102030	#f97316	t	2026-07-03 14:47:47.555127	2026-07-03 14:47:47.555127	\N	\N
637dac2e-6e0b-47ce-8761-1cfab4d7ebde	Cristiano Nunes	\N	Saeki	cristiano.nunes@saeki.com.br	\N	Fb@102030	#f97316	t	2026-07-02 19:06:41.732353	2026-07-02 19:06:41.732353	\N	\N
5109b2b2-61d8-489c-8079-2778f1004e35	Murilo Fumache	\N	Filtros Brasil	murilo.fumache@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.890861	2026-07-02 18:07:49.890861	\N	\N
da223c61-7654-44fb-9f88-55bb6823f376	Luiz Sperandio	\N	Sperandio	luizsperandio@sperandioafc.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 19:06:30.982665	2026-07-02 19:06:30.982665	\N	\N
6481e879-1555-4316-b836-e5d5dc32637e	Vivian Nascimento	\N	\N	vivian.nascimento@saeki.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 19:06:30.991417	2026-07-02 19:06:30.991417	\N	\N
54cd95da-5a5c-46c6-9ae0-c97f86f038ad	Mario	\N	1º Tabelião	mario@1tabeliaobraganca.com.br	\N	Fb@102030	#ef4444	t	2026-07-03 14:47:47.551886	2026-07-03 14:47:47.551886	\N	\N
6b5d2d9d-00fc-4429-926d-664ac6f34c3c	Produção Filtros Brasil	\N	Filtros Brasil	producao@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.915253	2026-07-02 18:07:49.915253	\N	\N
85f00c35-2e95-48cc-b0ce-7deafa47dfd8	marcia.alexandrino	\N	Sperandio	marcia.alexandrino@sperandioafc.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 19:06:30.984722	2026-07-02 19:06:30.984722	\N	\N
a3f20dcd-cb5d-4ecd-86ef-bbafd0676a66	Luis Jimenez	\N	Filtros Brasil	luis.jimenez@filtrosbrasil.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-02 18:07:49.863456	2026-07-02 18:07:49.863456	\N	\N
f2be5d44-d08e-47ca-809d-468509468580	tom	\N	Filtros Brasil	tom@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.943538	2026-07-02 18:07:49.943538	\N	\N
aea5f1dd-db9a-45f4-9d8c-5076bf586b69	Tiago Paiva	\N	Filtros Brasil	tiago.paiva@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.942273	2026-07-02 18:07:49.942273	\N	\N
c1a2f5be-04b8-4d61-9bc9-cfd05b59f01d	Ednilson  Silva	\N	Filtros Brasil	ednilson.silva@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.793074	2026-07-02 18:07:49.793074	\N	\N
576d8278-d287-488a-896a-6519851c3559	Faturamento | Fabrica	\N	Filtros Brasil	faturamento@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.80683	2026-07-02 18:07:49.80683	\N	\N
d92b7cd9-c198-406b-9620-514f3e38e8e7	SAC | FB	\N	Filtros Brasil	sac@filtrosbrasil.com.br	\N	Fb102030	#06b6d4	t	2026-07-02 18:07:49.933842	2026-07-02 18:07:49.933842	\N	\N
f285fd05-dab0-434a-b70e-945c2c57ca2d	Rafael Delaqua	\N	Filtros Brasil	rafael.delaqua@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.918956	2026-07-02 18:07:49.918956	\N	\N
3407fcf9-b4da-4e08-af74-cf70dac53848	Compras Fabrica	\N	Filtros Brasil	compras.fabrica@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.774962	2026-07-02 18:07:49.774962	\N	\N
26827d28-23ce-42e0-b113-2f2f1021cf3e	Alexandre	\N	1º Tabelião	alexandre@1tabeliaobraganca.com.br	\N	Fb@102030	#ef4444	t	2026-07-03 14:47:47.518567	2026-07-03 14:47:47.518567	\N	\N
29430caf-030e-49d9-ad90-f91242ed8f5f	Processo Seletivo | FB	\N	Filtros Brasil	processoseletivo@filtrosbrasil.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-02 18:07:49.913303	2026-07-02 18:07:49.913303	\N	\N
0842e3ee-458b-43fe-b323-ed53d7ff58d5	Mariana Ramos	\N	Saeki	mariana.ramos@saeki.com.br	\N	Fb@102030	#f59e0b	t	2026-07-02 19:06:41.748779	2026-07-02 19:06:41.748779	\N	\N
f1ec1c82-06a0-41cc-8f55-32833be3df04	Elias Leal	\N	Filtros Brasil	elias.leal@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.796449	2026-07-02 18:07:49.796449	\N	\N
f389f9d1-9949-4e97-ae29-0105866fc0bf	Silvana Pereira de Aleluia Campos	x	CosBrasil	silvana.campos@cosbrasilcosmetico.com.br	\N	Fb@102030	#06b6d4	t	2026-07-03 04:57:53.797264	2026-07-03 04:57:53.797264	\N	\N
1597e519-89ca-4bc7-9ff7-a516ea9cee67	Victor Silva	\N	Filtros Brasil	victor.silva@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.948762	2026-07-02 18:07:49.948762	\N	\N
a288e26c-a786-4c57-af56-a7efe8bc0160	Lucas Fonseca	x	CosBrasil	pcp.cosbrasil@cosbrasilcosmetico.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-03 04:57:53.776757	2026-07-03 04:57:53.776757	\N	\N
48075e2b-8d61-41e8-80e7-8235fbe9390e	FILTROS BRASIL INDUSTRIA E COMERCIO LTDA	\N	Filtros Brasil	admin@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.81219	2026-07-02 18:07:49.81219	\N	\N
178f941f-b759-41eb-8f0c-e76735c060cd	Financeiro Filtros Brasil	\N	Filtros Brasil	financeiro@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.813861	2026-07-02 18:07:49.813861	\N	\N
dba0145e-6802-4c41-bd69-2591259e15e7	Willian Pinheiro	\N	Filtros Brasil	willian.pinheiro@filtrosbrasil.com.br	\N	Yeshua0525!	#3b82f6	t	2026-07-02 18:07:49.949847	2026-07-02 18:07:49.949847	\N	\N
1f6dc4c8-ad2a-4370-816d-97a8430a4234	Brenda Alves	\N	Filtros Brasil	brenda.alves@filtrosbrasil.com.br	\N	Fb@102030	#f97316	t	2026-07-02 18:07:49.756186	2026-07-02 18:07:49.756186	\N	\N
6eadf292-57a6-4150-8b99-8277fc636714	Guilherme Ananias	\N	Filtros Brasil	guilherme.ananias@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.826913	2026-07-02 18:07:49.826913	\N	\N
14d6f44d-6f71-4e6e-8187-2597c49835d5	Rodrigo Mariano	Coordenador de SGI	Filtros Brasil	rodrigo.mariano@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-14 17:38:11.883082	2026-07-14 17:38:11.883082	\N	\N
e285931d-99a9-469e-9721-d0ae0a1d6e74	Rodrigo Siqueira | Tmax Tecnologia	\N	Filtros Brasil	rodrigo.siqueira_tmax.com.br#EXT#@filtrosbrasil.onmicrosoft.com	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.932607	2026-07-02 18:07:49.932607	\N	\N
14b3bfc4-7d31-47c1-ae31-66d8f43f9a9f	Alessandro Barbosa	\N	Filtros Brasil	alessandro.barbosa@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.722091	2026-07-02 18:07:49.722091	\N	\N
60ea8687-ceb0-45bc-8af9-06909eeb7d91	Josiane Souza	\N	Filtros Brasil	josiane.souza@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.836752	2026-07-02 18:07:49.836752	\N	\N
644474ba-a05b-4357-b507-da73649feebb	Rodrigo Mateus	\N	Filtros Brasil	rodrigo.mateus@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.931456	2026-07-02 18:07:49.931456	\N	\N
2b7dd7ab-a33d-41d8-a56a-808fb05650cf	Ana Santos	\N	Filtros Brasil	ana.santos@filtrosbrasil.com.br	\N	Honey2202!	#ef4444	t	2026-07-02 18:07:49.729807	2026-07-02 18:07:49.729807	\N	\N
ed357ba0-1533-406f-8f24-b5682ded311e	Vanessa Lima	x	CosBrasil	vanessa.lima@cosbrasilcosmetico.com.br	\N	Fb@102030	#ec4899	t	2026-07-03 04:57:53.799536	2026-07-03 04:57:53.799536	\N	\N
7f45ceee-c6fa-476f-8055-06ea90ff97e1	Felipe Frigo	\N	Filtros Brasil	felipe.frigo@filtrosbrasil.com.br	\N	Fb@102030	#ec4899	t	2026-07-02 18:07:49.808747	2026-07-02 18:07:49.808747	\N	\N
41163514-9702-4c4c-a58d-0969ac144cd0	Michele Batista da Silva	\N	Filtros Brasil	michele.silva@filtrosbrasil.com.br	\N	Fb@102030	#06b6d4	t	2026-07-02 18:07:49.886643	2026-07-02 18:07:49.886643	\N	\N
e5180bc4-f6db-427b-a49e-b55b0527b4be	Qualidade | FB	\N	Filtros Brasil	qualidade@filtrosbrasil.com.br	\N	Fb@102030	#3b82f6	t	2026-07-02 18:07:49.917138	2026-07-02 18:07:49.917138	\N	\N
9c8d85e5-a387-42fe-8392-dec9ac850417	Monica Fumachi	\N	Filtros Brasil	monica.fumachi@filtrosbrasil.com.br	\N	Fb@102030	#ef4444	t	2026-07-02 18:07:49.888876	2026-07-02 18:07:49.888876	\N	\N
45206da3-d25a-4cbb-bb7a-9c73afd68b13	Suport TI | Ticket	\N	Filtros Brasil	suport.ti@filtrosbrasil.com.br	\N	Fb@102030	#10b981	t	2026-07-02 18:07:49.939585	2026-07-02 18:07:49.939585	\N	\N
20914f14-538a-4833-9745-d1df4ef9f0fa	Cesar	\N	1º Tabelião	cesar.cavallaro@1tabeliaobraganca.com.br	\N	Fb@102030	#10b981	t	2026-07-03 14:47:47.525488	2026-07-03 14:47:47.525488	\N	\N
de8eecc5-f137-4265-a2f3-61e5b724ba78	Juliana Aguiar	\N	Filtros Brasil	juliana.aguiar@filtrosbrasil.com.br	\N	Fb@102030	#8b5cf6	t	2026-07-02 18:07:49.840863	2026-07-02 18:07:49.840863	\N	\N
6ff018b8-1bf9-4df5-8526-fb97d0b43041	Tauane	\N	1º Tabelião	tauane@1tabeliaobraganca.com.br	\N	Fb@102030	#3b82f6	t	2026-07-03 14:47:47.553523	2026-07-03 14:47:47.553523	\N	\N
9989d9aa-bd85-45ca-8d21-1ad6f2fc87af	Adriana	\N	Saeki	adriana@saeki.com.br	_	Fb@102030	#ec4899	t	2026-07-08 14:04:33.195544	2026-07-08 14:04:33.195544	\N	\N
16c0bc57-5960-40cb-9ab5-d51d4f7cf59e	Bruno	\N	1º Tabelião	bruno@1tabeliaobraganca.com.br	\N	Fb@102030	#ec4899	t	2026-07-03 14:47:47.523265	2026-07-03 14:47:47.523265	\N	\N
\.


--
-- Data for Name: departments; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.departments (id, name, company_id, active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: groups; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.groups (id, name, active, created_at, updated_at) FROM stdin;
8b534c79-ac65-4612-9fff-d7c938357695	Agentes	t	2026-07-02 15:46:58.403833	2026-07-02 15:46:58.403833
ac96085a-0f69-4e70-a7b4-dd4a5b23f11b	Supervisores	t	2026-07-02 15:46:58.404954	2026-07-02 15:46:58.404954
6b922319-9a14-403c-a35d-7597364507e9	Usuários	t	2026-07-02 15:46:58.406036	2026-07-02 15:46:58.406036
d04e8196-fd04-4fcc-86cc-2a217e1d414d	TMAX	t	2026-07-02 15:46:58.407125	2026-07-02 15:46:58.407125
bd5bc239-825b-42e1-8138-6b78277abbb3	MASTERSAE	t	2026-07-02 15:46:58.408146	2026-07-02 15:46:58.408146
85b084e0-5f5b-4c24-a837-9977d67dc702	Administradores	t	2026-07-02 15:46:58.402608	2026-07-02 15:46:58.402608
\.


--
-- Data for Name: notif_settings; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.notif_settings (id, evt_created, evt_reply, evt_closed, admin_email, tpl_created_subject, tpl_created_body, tpl_reply_subject, tpl_reply_body, tpl_resolved_subject, tpl_resolved_body, active, created_at, updated_at) FROM stdin;
515d48df-949e-48ed-bc6c-9f77b9705c28	t	t	t	ticket.consultoria@tmax.com.br	Chamado #{ticket} recebido com sucesso!	Olá {nome},\n\nSeu chamado #{ticket} foi registrado em nosso sistema.\n\n📅 Data de abertura: {data} às {hora}\n\n📝 Assunto: {assunto}\n\nEm breve nossa equipe entrará em contato.\n\nAtenciosamente,\n\nSuporte Técnico	Nova resposta no chamado #{ticket}	Olá {nome},\n\nVocê recebeu uma nova resposta no seu chamado #{ticket}.\n\n💬 Resposta do suporte:\n\n{resposta}\n\nPara visualizar ou responder, acesse o portal.\n\nAtenciosamente,\n\nSuporte Técnico	Chamado #{ticket} resolvido!	Olá {nome},\n\nSeu chamado #{ticket} foi resolvido com sucesso! ✅\n\nFicamos à disposição para qualquer dúvida.\n\nPrecisando, é só nos chamar!\n\nAtenciosamente,\n\nSuporte Técnico	t	2026-07-02 15:46:58.55375	2026-07-02 15:46:58.55375
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.notifications (id, user_id, title, message, is_read, link, created_at) FROM stdin;
\.


--
-- Data for Name: password_reset_tokens; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.password_reset_tokens (id, email, token, expires_at, created_at) FROM stdin;
\.


--
-- Data for Name: replies; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.replies (id, ticket_id, author, role, text, date, active, created_at, updated_at) FROM stdin;
97d0b62b-d102-4ca2-bbb0-a122903c8bfb	8	Rodrigo Siqueira	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Daniel Formigari"	2026-07-03 17:41:36.349	t	2026-07-03 17:41:37.931102	2026-07-03 17:41:37.931102
2279178a-07b8-47c6-80d3-40cd166c33ef	13	Rodrigo Siqueira	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Andre Luis"	2026-07-07 20:32:45.719	t	2026-07-07 20:32:47.064476	2026-07-07 20:32:47.064476
b3212e9e-1878-41ee-8734-e41430ce2e05	14	Rodrigo Siqueira	agent	Chamado criado por Rodrigo Siqueira em nome de Beatriz de Oliveira Moreira.	2026-07-07 20:49:39.32	t	2026-07-07 20:49:39.320826	2026-07-07 20:49:39.320826
2e53f238-bd60-4f7c-9fd1-60e499bc8492	15	Rodrigo Siqueira	agent	Chamado criado por Rodrigo Siqueira em nome de Beatriz de Oliveira Moreira.	2026-07-07 20:50:33.429	t	2026-07-07 20:50:33.430644	2026-07-07 20:50:33.430644
1e031c22-9433-4992-ac87-5d9ab4e233f8	14	Rodrigo Siqueira	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-07 20:50:37.622	t	2026-07-07 20:50:38.88047	2026-07-07 20:50:38.88047
3cfda438-3140-42a4-8f6f-77021a3d29eb	15	Rodrigo Siqueira	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-07 20:50:42.271	t	2026-07-07 20:50:43.423472	2026-07-07 20:50:43.423472
ca5601e3-9a92-4653-be7c-417b00d980d6	14	Fabio Trevisiol	agent	Realizado a mudança de mesa e equipamento como solicitado.	2026-07-08 11:12:44.026	t	2026-07-08 11:12:45.047008	2026-07-08 11:12:45.047008
cc4926e9-6623-4835-a993-9f7313d2a35e	15	Fabio Trevisiol	agent	Bom Dia! Realizado a instalação aplicativo de VPN como solicitado	2026-07-08 11:14:53.927	t	2026-07-08 11:14:54.889054	2026-07-08 11:14:54.889054
784eae61-1c7b-4aa0-be5a-eae7065f4647	18	Fabio Trevisiol	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Roberta Alonso"	2026-07-08 13:45:20.619	t	2026-07-08 13:45:22.201054	2026-07-08 13:45:22.201054
a40bab9c-b194-45e8-b866-2365b7f950d5	13	Andre Luis	agent	⚡ O agente Andre Luis alterou a criticidade de Baixa para Média	2026-07-08 15:45:26.988	t	2026-07-08 15:45:30.238058	2026-07-08 15:45:30.238058
1bff7984-23d6-4a29-a2da-0518b07876b7	13	Andre Luis	agent	⚡ O agente Andre Luis alterou a criticidade de Média para Urgente	2026-07-08 15:45:28.652	t	2026-07-08 15:45:30.243768	2026-07-08 15:45:30.243768
a593c77b-8d1a-43c2-b94e-ae5a1ef7f972	13	Andre Luis	agent	⚡ O agente Andre Luis alterou a criticidade de Urgente para Baixa	2026-07-08 15:45:30.315	t	2026-07-08 15:45:32.809847	2026-07-08 15:45:32.809847
d76bda07-dd3a-4d64-8092-9711485bde84	23	Rodrigo Siqueira	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Rodrigo Siqueira"	2026-07-08 18:08:34.373	t	2026-07-08 18:08:35.562365	2026-07-08 18:08:35.562365
aa93cb65-a530-4483-a32b-6dbd4b4c1c70	25	Rodrigo Siqueira	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-09 12:23:20.687	t	2026-07-09 12:23:21.298586	2026-07-09 12:23:21.298586
ea7dbc5e-3b32-4ab5-87d5-e7b5a061b8b7	25	Fabio Trevisiol	agent	Realizado a instalação do Aplicativo como solicitado.	2026-07-09 13:17:55.249	t	2026-07-09 13:17:56.154049	2026-07-09 13:17:56.154049
53ad929f-34ef-4cf3-9c0e-698c0bc3a0a0	27	Fabio Trevisiol	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-09 13:23:35.794	t	2026-07-09 13:23:36.671456	2026-07-09 13:23:36.671456
b5fe612a-243a-4286-8cac-fb86bb593431	27	Fabio Trevisiol	agent	Realizado a operação da assinatura como solicitado.	2026-07-09 13:24:11.343	t	2026-07-09 13:24:12.237002	2026-07-09 13:24:12.237002
641b47b7-d721-4e8b-9d5e-301878d52b73	20	Fabio Trevisiol	agent	Realizado a troca do PC - Para o notebook. como solicitado.	2026-07-13 14:39:29.96	t	2026-07-13 14:39:27.52614	2026-07-13 14:39:27.52614
82286d59-0933-40bc-8e31-ebc89628ad59	32	Rodrigo Siqueira	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Rodrigo Siqueira"	2026-07-13 16:31:51.16	t	2026-07-13 16:31:51.598178	2026-07-13 16:31:51.598178
b8a2777a-2e20-47b6-bb9f-4abc7e46b91d	13	Rodrigo Siqueira	agent	⚡ Alterou o técnico responsável de "Andre Luis" para "Rodrigo Siqueira"	2026-07-13 16:32:17.92	t	2026-07-13 16:32:17.975465	2026-07-13 16:32:17.975465
789860ee-cfe7-4a2c-a784-332daf43ea2c	29	Fabio Trevisiol	agent	Realizado a instalação do Aplicativo como solicitado.	2026-07-13 17:35:57.998	t	2026-07-13 17:35:55.668923	2026-07-13 17:35:55.668923
e2b5db39-89a6-4a48-ab7f-31e740f85963	33	Rodrigo Siqueira	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-13 18:10:36.346	t	2026-07-13 18:10:36.465633	2026-07-13 18:10:36.465633
72d8ba76-b827-4e22-a5d5-0c20fc9bb325	23	Rodrigo Siqueira	agent	Realizado ajustes na Otimização do CACHE das Páginas do JSADM.	2026-07-13 18:11:36.094	t	2026-07-13 18:11:35.81888	2026-07-13 18:11:35.81888
a06cc28c-08f7-4676-96d5-1d885604da9b	33	Fabio Trevisiol	agent	Boa Tarde, realizado a configuração do e-mail financeiro como solicitado.	2026-07-13 18:47:17.426	t	2026-07-13 18:47:14.867112	2026-07-13 18:47:14.867112
c25af99e-1a03-4312-b83c-10253d8a76b5	35	Rodrigo Siqueira	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Rodrigo Siqueira"	2026-07-15 11:24:14.53	t	2026-07-15 11:24:12.30123	2026-07-15 11:24:12.30123
af64d105-07e3-4663-b178-1b0880c63637	13	Rodrigo Siqueira	agent	Isabela, bom dia! Tudo bem?\nUma dúvida o André fez essa instalação do SHODO para você? \nOu está pendente ?	2026-07-15 11:25:37.095	t	2026-07-15 11:25:34.884704	2026-07-15 11:25:34.884704
1d771d48-53fc-445a-8f36-a479587624c1	13	Isabela Amaral	user	oi rodrigo , tudo certo por enquanto obrigada	2026-07-15 12:11:44.379	t	2026-07-15 12:11:43.84464	2026-07-15 12:11:43.84464
fc57c8f2-b949-4add-834e-2cadc335657a	36	Fabio Trevisiol	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-15 13:24:48.821	t	2026-07-15 13:24:49.412709	2026-07-15 13:24:49.412709
f6c62d2d-3f84-4279-b3d6-eb8ffadbd441	36	Fabio Trevisiol	agent	Bom Dia! Realizado atualização da chave de segurança do sistema. E voltou a funcionar	2026-07-15 13:25:32.449	t	2026-07-15 13:25:33.113999	2026-07-15 13:25:33.113999
5b420fea-5cce-46fa-8ae1-a38506c812c8	40	Fabio Trevisiol	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-16 16:34:07.7	t	2026-07-16 16:34:08.604379	2026-07-16 16:34:08.604379
02cbdbf2-4caf-4820-b600-5236db48dce1	40	Fabio Trevisiol	agent	Realizado a Instalação do PC como Solicitado.	2026-07-16 17:49:52.686	t	2026-07-16 17:49:53.591565	2026-07-16 17:49:53.591565
b004b196-ff14-43bf-8395-09419e307f31	32	Rodrigo Siqueira	agent	Ativei uma nova configuração de sincronização da conta para que os e-mails excluídos da Caixa de Entrada sejam enviados corretamente para a pasta Itens Excluídos.\n\nDe acordo com a Microsoft, a replicação dessa alteração pode levar entre 2 e 4 horas para ser aplicada.\n\nApós esse período, caso o comportamento continue o mesmo, por gentileza me informe para que eu possa dar continuidade à análise.	2026-07-17 19:25:46.757	t	2026-07-17 19:25:47.418427	2026-07-17 19:25:47.418427
3b1b602b-5d4f-4b35-a13e-176f73c7398d	43	Daniel Formigari	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-20 11:39:21.697	t	2026-07-20 11:39:17.90598	2026-07-20 11:39:17.90598
4e498bea-ae8a-47b2-868f-59beda1d36c6	43	Sarah Olanda	user	Também não consigo acessar enviar nenhum e-mail.	2026-07-20 12:08:31.918	t	2026-07-20 12:08:32.031874	2026-07-20 12:08:32.031874
0d2c00ef-90e3-493e-abe1-97425cab2ddd	43	Fabio Trevisiol	agent	Bom Dia! Foi realizado a remanejamento da conta sarah.almeida para sarah.olanda.	2026-07-20 12:33:38.082	t	2026-07-20 12:33:39.070903	2026-07-20 12:33:39.070903
44fde343-1b68-4282-8813-6688a75d9044	44	Daniel Formigari	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-20 13:04:32.929	t	2026-07-20 13:04:29.260413	2026-07-20 13:04:29.260413
3335191b-0c07-4e73-b306-64612fb3b01d	44	Fabio Trevisiol	agent	Realizado o Mapeamento das Unidades como solicitado.	2026-07-20 14:42:27.961	t	2026-07-20 14:42:28.726045	2026-07-20 14:42:28.726045
6ae2bbbd-10c2-4e7b-a222-7b53bf5befd1	45	Fabio Trevisiol	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-20 14:42:58.371	t	2026-07-20 14:42:59.119145	2026-07-20 14:42:59.119145
1000a82e-bf2b-418e-b86e-fbc0f1e9189b	45	Fabio Trevisiol	agent	Bom Dia! A TV estava com o botão geral desligado. E o cabo HDMI estava mal encaixado na TV.	2026-07-20 14:43:41.955	t	2026-07-20 14:43:42.705823	2026-07-20 14:43:42.705823
54500f9c-3c03-4bb9-919c-fc7bbd954714	46	Daniel Formigari	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-20 17:03:06.057	t	2026-07-20 17:03:02.295945	2026-07-20 17:03:02.295945
b3513bb1-0788-4d79-a140-0dfc4d2d0530	46	Fabio Trevisiol	agent	Adicionado o e-mail do usuario ao grupo laudos, como solicitado.	2026-07-20 17:18:22.664	t	2026-07-20 17:18:23.605885	2026-07-20 17:18:23.605885
74289c85-4431-4b2e-aea3-b6617d4ff2d3	49	Fabio Trevisiol	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-21 11:05:13.534	t	2026-07-21 11:05:14.329151	2026-07-21 11:05:14.329151
89fbb092-8347-4f4b-9197-f2f436b80ece	49	Fabio Trevisiol	agent	Bom Dia! Realizado disponibilidade do acesso ao PowerBI Operações como solicitado.	2026-07-21 12:43:45.536	t	2026-07-21 12:43:46.345769	2026-07-21 12:43:46.345769
d7f0bc42-d0e8-4fab-81cb-73570fd9476a	52	Fabio Trevisiol	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Roberta Alonso"	2026-07-21 14:31:36.739	t	2026-07-21 14:31:37.5283	2026-07-21 14:31:37.5283
fac1f574-08cc-4acd-a902-edca298e09ea	54	Fabio Trevisiol	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-21 17:45:42.544	t	2026-07-21 17:45:43.475625	2026-07-21 17:45:43.475625
6dcc8175-a9ed-45c6-81e7-9f8ac840d5ea	54	Fabio Trevisiol	agent	Boa Tarde. Criado uma caixa compartilhada com nome Come como solicitado.	2026-07-21 17:46:21.492	t	2026-07-21 17:46:22.481025	2026-07-21 17:46:22.481025
3c073b37-32ee-4a0e-b0d8-6d611d56913f	55	Daniel Formigari	agent	⚡ Alterou o técnico responsável de "Não atribuído" para "Fabio Trevisiol"	2026-07-22 10:58:30.185	t	2026-07-22 10:58:30.758804	2026-07-22 10:58:30.758804
71874617-28f9-4970-a373-a816dabae5ea	57	Daniel Formigari	agent	Chamado criado por Daniel Formigari em nome de Fabio.	2026-07-22 11:30:59.806	t	2026-07-22 11:30:59.806579	2026-07-22 11:30:59.806579
d0aaddea-f7aa-4700-8b27-f2a8e5f77f12	58	Daniel Formigari	agent	Chamado criado por Daniel Formigari em nome de Cesar.	2026-07-22 11:31:36.51	t	2026-07-22 11:31:36.511167	2026-07-22 11:31:36.511167
d4b2d34f-1261-4726-8fd8-0400514e7b77	59	Daniel Formigari	agent	Chamado criado por Daniel Formigari em nome de Francisco.	2026-07-22 11:33:34.035	t	2026-07-22 11:33:34.036014	2026-07-22 11:33:34.036014
5c222d88-46fc-4f44-874f-077c65c6abde	55	Fabio Trevisiol	agent	Bom Dia, realizado a instalação de um pente memoria 8GB como solicitado. Notebook se encontra atualmente com 12GB de RAM.	2026-07-22 11:56:17.205	t	2026-07-22 11:56:17.821025	2026-07-22 11:56:17.821025
e3838957-17ad-48c0-8247-829895b6e1a8	60	Daniel Formigari	agent	Chamado criado por Daniel Formigari em nome de Cesar.	2026-07-22 13:40:05.566	t	2026-07-22 13:40:05.567343	2026-07-22 13:40:05.567343
27385112-d0d3-420d-af5a-868a441a2bb0	61	Andrea Santos	user	Pedido: 320804 - Comercial Casa dos Pneus	2026-07-22 13:56:50.162	t	2026-07-22 13:56:50.396404	2026-07-22 13:56:50.396404
db769dc9-065a-461b-81ba-ce320ad23f93	62	Fabio Trevisiol	agent	Boa Tarde! Problema de anexar arquivo solucionado.	2026-07-22 17:19:18.222	t	2026-07-22 17:19:18.999357	2026-07-22 17:19:18.999357
\.


--
-- Data for Name: session; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.session (sid, sess, expire) FROM stdin;
L3LMxNFY7fzIErUgKQHb1mjT1BZigqvh	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-22T17:35:39.047Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"1aa76ed9-a183-49c3-b364-49ca9f7146cb","name":"Jessica Serafina","email":"jessica.serafina@filtrosbrasil.com.br","company":"Filtros Brasil","avatar":null,"type":"user"}}	2026-07-22 17:35:40
n7RAjW_zzn_v2d5L2SeKBEPxL1S_uJYL	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-22T17:37:09.568Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"1aa76ed9-a183-49c3-b364-49ca9f7146cb","name":"Jessica Serafina","email":"jessica.serafina@filtrosbrasil.com.br","type":"user","company":"Filtros Brasil"}}	2026-07-22 17:37:10
xNlnVQf-a32nnF88RGlLbFC4Mtj_h17i	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-22T19:15:49.838Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"0ed274e8-c7b8-4890-863a-c13bed836a92","name":"Fabio Trevisiol","email":"fabio.trevisiol@tmax.com.br","role":"admin","group":"TMAX","avatar":null,"type":"admin","companiesPermitted":null}}	2026-07-22 19:15:50
nGPbBv5g3z0fwOXWLJUWK37np3h09vZ7	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-22T19:32:22.657Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"9dca16ac-278b-4744-b54b-0ca0afbbfd21","name":"Pedro Niza","email":"pedro.niza@filtrosbrasil.com.br","type":"user","company":"Filtros Brasil"}}	2026-07-22 19:32:23
kH7HxDtcu0ukdNbPK2IqoX2Cwh_jq1rz	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-22T20:25:21.995Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"2e12c2bd-eaa3-4b13-bd8d-f7cc22d600b7","name":"Luan Cardoso","email":"luan.cardoso@filtrosbrasil.com.br","company":"Filtros Brasil","avatar":null,"type":"user"}}	2026-07-22 20:25:22
D_33o3rqTPn9OPLODiLFj-3t6AsW5hJN	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-22T20:32:20.582Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"2e12c2bd-eaa3-4b13-bd8d-f7cc22d600b7","name":"Luan Cardoso","email":"luan.cardoso@filtrosbrasil.com.br","type":"user","company":"Filtros Brasil"}}	2026-07-22 20:32:21
2MHXsOWGZQB5u61XgL1UxvMTro3s9DqL	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T10:57:50.542Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"dec14925-4a08-46fb-8fd8-88e85f2370aa","name":"Daniel Formigari","email":"daniel.formigari@tmax.com.br","role":"admin","group":"TMAX","avatar":null,"type":"admin","companiesPermitted":null}}	2026-07-23 10:57:51
5kvD5Uo0-hzhKQgR6aoRcJUyCF6iow17	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T11:30:59.842Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"dec14925-4a08-46fb-8fd8-88e85f2370aa","name":"Daniel Formigari","email":"daniel.formigari@tmax.com.br","type":"admin","role":"admin","companiesPermitted":null}}	2026-07-23 11:31:00
bq4zM6SB3xl3Xe0-PG4NT31TzP74CAI4	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T11:31:36.538Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"dec14925-4a08-46fb-8fd8-88e85f2370aa","name":"Daniel Formigari","email":"daniel.formigari@tmax.com.br","type":"admin","role":"admin","companiesPermitted":null}}	2026-07-23 11:31:37
klcyXZBhTiLv_UacdNcqwDms-RFXKxx-	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T11:33:34.065Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"dec14925-4a08-46fb-8fd8-88e85f2370aa","name":"Daniel Formigari","email":"daniel.formigari@tmax.com.br","type":"admin","role":"admin","companiesPermitted":null}}	2026-07-23 11:33:35
v0G9bMUvK7I_WkjYL0KIFumyikZ0L3b6	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T11:55:09.676Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"0ed274e8-c7b8-4890-863a-c13bed836a92","name":"Fabio Trevisiol","email":"fabio.trevisiol@tmax.com.br","role":"admin","group":"TMAX","avatar":null,"type":"admin","companiesPermitted":null}}	2026-07-23 11:55:10
4jlhkcLSg8YZw1AtCbwqaWtVTjV0gBkn	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T12:39:08.442Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"7c7ab218-a6d3-4a8e-8da8-e8da6f5c7ce3","name":"Rodrigo Siqueira","email":"rodrigo.siqueira@tmax.com.br","role":"admin","group":"TMAX","avatar":"/uploads/attachments/attach-1784298261734-435149543.jpeg","type":"admin","companiesPermitted":null}}	2026-07-23 12:39:09
MCChJnGi5oUGZQFyJV5FcO2Cq_-Rt26w	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T12:39:31.861Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"0ed274e8-c7b8-4890-863a-c13bed836a92","name":"Fabio Trevisiol","email":"fabio.trevisiol@tmax.com.br","role":"admin","group":"TMAX","avatar":null,"type":"admin","companiesPermitted":null}}	2026-07-23 12:39:32
Y1c6Y1AwfrBKSoTeUSDCg_Est4zzrNS9	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T13:08:24.692Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"0ed274e8-c7b8-4890-863a-c13bed836a92","name":"Fabio Trevisiol","email":"fabio.trevisiol@tmax.com.br","role":"admin","group":"TMAX","avatar":null,"type":"admin","companiesPermitted":null}}	2026-07-23 13:08:25
qNmRalipwO5yTixBseh3Bc0ZWwUuQ1KU	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T13:13:30.307Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"2e12c2bd-eaa3-4b13-bd8d-f7cc22d600b7","name":"Luan Cardoso","email":"luan.cardoso@filtrosbrasil.com.br","company":"Filtros Brasil","avatar":null,"type":"user"}}	2026-07-23 13:13:31
lYPhnjdozlSrupqPBEXWd1o0MlD0p3-F	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T13:40:05.593Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"dec14925-4a08-46fb-8fd8-88e85f2370aa","name":"Daniel Formigari","email":"daniel.formigari@tmax.com.br","type":"admin","role":"admin","companiesPermitted":null}}	2026-07-23 13:40:06
od_ZKkRE8H28YZvVoor3dgQQdpn-_IUV	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T13:56:04.689Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"a1ca7d5c-c916-47e8-889d-f242e6a808c2","name":"Andrea Santos","email":"andrea.santos@filtrosbrasil.com.br","type":"user","company":"Filtros Brasil"}}	2026-07-23 13:56:05
VoVSxgVc109mhnmANkryh8np9C40xX_P	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T14:18:05.850Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"dec14925-4a08-46fb-8fd8-88e85f2370aa","name":"Daniel Formigari","email":"daniel.formigari@tmax.com.br","role":"admin","group":"TMAX","avatar":null,"type":"admin","companiesPermitted":null}}	2026-07-23 14:18:06
5vQE2byM_3g8rkbYkYLNkArNqs5TqOdF	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T15:21:08.007Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"7c7ab218-a6d3-4a8e-8da8-e8da6f5c7ce3","name":"Rodrigo Siqueira","email":"rodrigo.siqueira@tmax.com.br","role":"admin","group":"TMAX","avatar":"/uploads/attachments/attach-1784298261734-435149543.jpeg","type":"admin","companiesPermitted":null}}	2026-07-23 15:21:09
wKBUX7yzRvRt5rnAT1Jibpjp9_BYniLc	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T15:23:14.952Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"ca0bd0b7-957f-4c37-9cbe-769ade0e4578","name":"Iza Garcia","email":"iza.garcia@filtrosbrasil.com.br","company":"Filtros Brasil","avatar":null,"type":"user"}}	2026-07-23 15:23:15
SoXG-OmEwt-KmA-Q_H1Wa55JTk2XGwrN	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T15:24:45.616Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"ca0bd0b7-957f-4c37-9cbe-769ade0e4578","name":"Iza Garcia","email":"iza.garcia@filtrosbrasil.com.br","type":"user","company":"Filtros Brasil"}}	2026-07-23 15:24:46
D9snljGJzSw6bD1S280Z4HugiE92IVq2	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T16:54:22.531Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"2d8777f2-9308-49b9-abf4-e5266fc8ff89","name":"Rafael Toledo","email":"rafael.toledo@filtrosbrasil.com.br","company":"Filtros Brasil","avatar":null,"type":"user"}}	2026-07-23 16:54:23
lpt-WjQe_hOtQohw0BUPXaFK-HzD28fN	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T17:01:35.968Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"2d8777f2-9308-49b9-abf4-e5266fc8ff89","name":"Rafael Toledo","email":"rafael.toledo@filtrosbrasil.com.br","type":"user","company":"Filtros Brasil"}}	2026-07-23 17:01:36
ICQZNMrZgqxUPs21xNXedJoHafw7WHAf	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T17:29:22.093Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"3ec235e7-b271-404e-a547-e77f96805017","name":"André Gomes","email":"andre.silva@filtrosbrasil.com.br","company":"Filtros Brasil","avatar":null,"type":"user"}}	2026-07-23 17:29:23
zstFVvNVqBhlYba_exwvHvpYGCXG_gCw	{"cookie":{"originalMaxAge":86400000,"expires":"2026-07-23T17:34:01.635Z","secure":true,"httpOnly":true,"path":"/"},"user":{"id":"3ec235e7-b271-404e-a547-e77f96805017","name":"André Gomes","email":"andre.silva@filtrosbrasil.com.br","type":"user","company":"Filtros Brasil"}}	2026-07-23 17:34:02
\.


--
-- Data for Name: slas; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.slas (id, company_id, prio, first_response_time, resolution_time, active, created_at, updated_at) FROM stdin;
da08be9b-8b21-4810-b38c-744cad41c2e0	\N	baixa	480	2880	t	2026-07-08 15:18:49.724539	2026-07-22 17:19:24.631
9693bcf8-31f3-4f53-9a14-35582f683e59	\N	media	240	1440	t	2026-07-08 15:18:49.726266	2026-07-22 17:19:24.636
3fc7e330-7f63-4129-98de-250e70d876f5	\N	alta	120	480	t	2026-07-08 15:18:49.727271	2026-07-22 17:19:24.638
de1c9160-b729-412a-9e21-9bba19843521	\N	urgente	30	120	t	2026-07-08 15:18:49.72823	2026-07-22 17:19:24.64
18d56ddc-3513-4dc7-b97f-bfdf37f6804a	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	baixa	240	1440	t	2026-07-10 22:38:46.71113	2026-07-22 17:19:24.641
c56ad806-13b9-445e-834e-3f623b8e20d3	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	media	120	720	t	2026-07-10 22:38:46.713022	2026-07-22 17:19:24.643
8ebf337b-0da8-4201-87e4-fe4ab09fa018	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	alta	60	240	t	2026-07-10 22:38:46.714177	2026-07-22 17:19:24.644
978fb987-d399-4040-bd6c-e6cf91fc2211	4f8a1966-5ac7-4396-b82d-34fe5cce71c2	urgente	15	60	t	2026-07-10 22:38:46.715242	2026-07-22 17:19:24.645
\.


--
-- Data for Name: templates; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.templates (id, title, content, active, created_at) FROM stdin;
\.


--
-- Data for Name: ticket_approvals; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.ticket_approvals (id, ticket_id, approver_email, status, notes, created_at, processed_at) FROM stdin;
\.


--
-- Data for Name: ticket_attachments; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.ticket_attachments (id, ticket_id, nome_original, nome_arquivo, extensao, mime_type, tamanho, caminho_arquivo, data_upload, usuario_upload) FROM stdin;
7	18	f0580319-3cb2-4de8-91c4-b8ddcca8acad.png	attach-1783514303323-786951709.png	.png	image/png	154277	/uploads/attachments/attach-1783514303323-786951709.png	2026-07-08 12:38:23.39	Pedro Niza
8	18	24ac1de2-2788-429b-88bf-0270d374a087.png	attach-1783514303361-999439223.png	.png	image/png	11697	/uploads/attachments/attach-1783514303361-999439223.png	2026-07-08 12:38:23.394	Pedro Niza
10	26	Politicas de desconto 2026.xlsx	attach-1783600928104-417000282.xlsx	.xlsx	application/vnd.openxmlformats-officedocument.spreadsheetml.sheet	10942	/uploads/attachments/attach-1783600928104-417000282.xlsx	2026-07-09 12:42:08.126	Luan Cardoso
11	30	Tabela2026_18PRO+_Cod296.xlsx	attach-1783945159145-92312666.xlsx	.xlsx	application/vnd.openxmlformats-officedocument.spreadsheetml.sheet	45596	/uploads/attachments/attach-1783945159145-92312666.xlsx	2026-07-13 12:19:19.423	Luan Cardoso
12	30	Tabela2026_BASE18_Cod295.xlsx	attach-1783945159146-957437044.xlsx	.xlsx	application/vnd.openxmlformats-officedocument.spreadsheetml.sheet	45259	/uploads/attachments/attach-1783945159146-957437044.xlsx	2026-07-13 12:19:19.428	Luan Cardoso
13	30	Tabela2026_12PRO+_Cod299.xlsx	attach-1783945159147-478681158.xlsx	.xlsx	application/vnd.openxmlformats-officedocument.spreadsheetml.sheet	45243	/uploads/attachments/attach-1783945159147-478681158.xlsx	2026-07-13 12:19:19.43	Luan Cardoso
14	30	Tabela2026_BASE12_Cod298.xlsx	attach-1783945159151-173311548.xlsx	.xlsx	application/vnd.openxmlformats-officedocument.spreadsheetml.sheet	45253	/uploads/attachments/attach-1783945159151-173311548.xlsx	2026-07-13 12:19:19.432	Luan Cardoso
15	30	Tabela2026_7PRO+_Cod297.xlsx	attach-1783945159156-392094159.xlsx	.xlsx	application/vnd.openxmlformats-officedocument.spreadsheetml.sheet	45286	/uploads/attachments/attach-1783945159156-392094159.xlsx	2026-07-13 12:19:19.434	Luan Cardoso
16	41	imagem (1).png	attach-1784215391552-129081372.png	.png	image/png	132603	/uploads/attachments/attach-1784215391552-129081372.png	2026-07-16 15:23:12.153	Rodrigo Mariano
17	43	imagem.png	attach-1784546085919-107195925.png	.png	image/png	4862	/uploads/attachments/attach-1784546085919-107195925.png	2026-07-20 11:14:45.932	Sarah Olanda
18	47	imagem (2).png	attach-1784568357039-225227606.png	.png	image/png	200226	/uploads/attachments/attach-1784568357039-225227606.png	2026-07-20 17:25:57.073	Rodrigo Mariano
19	48	Captura de tela 2026-07-20 174152.png	attach-1784580234311-445528039.png	.png	image/png	14398	/uploads/attachments/attach-1784580234311-445528039.png	2026-07-20 20:43:54.327	Luan Cardoso
20	62	SC.PNG	attach-1784733885558-973771032.png	.png	image/png	53099	/uploads/attachments/attach-1784733885558-973771032.png	2026-07-22 15:24:45.586	Iza Garcia
\.


--
-- Data for Name: ticket_events; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.ticket_events (id, ticket_id, event_type, actor_name, description, previous_value, new_value, created_at) FROM stdin;
b1564b51-8cce-465c-acd4-146eb70ece28	29	TicketCreated	beatriz.oliveira@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-13 10:29:17.306
e29f6d7b-2b70-4e10-b89f-e1a0b53836e0	30	TicketCreated	luan.cardoso@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-13 12:19:19.438
b84125eb-1428-408d-a493-b9f7bec42e14	31	TicketCreated	pedro.dickfeldt@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-13 14:13:31.913
fa4f58cd-08f7-4d21-aa54-58d859dad20b	32	TicketCreated	bianca.nunes@saeki.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-13 14:26:44.651
ee5f271e-a5d3-4578-8f9d-459972d3d10c	33	TicketCreated	ana.santos@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-13 17:52:12.923
09aa6cda-ba54-418d-8951-1c395f007fd3	34	TicketCreated	luan.cardoso@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-14 15:37:16.983
d0ebb760-010e-45bc-a95e-318d9743751c	35	TicketCreated	bianca.nunes@saeki.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-14 16:26:56.823
d6117a4a-5fd3-4592-ba66-941cf78fd093	36	TicketCreated	beatriz.oliveira@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-15 12:59:51.483
4f6bed29-621d-4702-b765-76a28dea5796	37	TicketCreated	ana.santos@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-15 18:30:19.135
99d159bf-65eb-4fab-b1a6-66a62f1e91e8	38	TicketCreated	willian.pinheiro@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-15 19:08:42.884
ae92f2c9-7c1b-498e-83ec-d8b096f12a40	39	TicketCreated	andre.silva@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-16 11:18:39.454
4a050656-d59d-4755-b76f-b2e21135f8c7	40	TicketCreated	maria.eduarda@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-16 14:40:31.56
9dc2ae52-8a2a-435c-9623-91c181df47c3	41	TicketCreated	rodrigo.mariano@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-16 15:23:12.158
6f984f4a-c772-4f37-a77a-0efc1cd6d593	42	TicketCreated	andre.silva@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-17 17:30:36.11
83acf4a7-d7d8-484a-9611-53c1f5d1f6db	43	TicketCreated	sarah.olanda@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-20 11:14:45.935
4792509a-ea3e-4117-b6f4-0934c98ff856	44	TicketCreated	arthur.amorim@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-20 12:43:55.895
66797b6a-4a0d-4ead-813a-794197fc3887	45	TicketCreated	maria.eduarda@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-20 13:49:09.742
a0f88dfe-f0f0-41bd-844a-7f67c04adeb3	46	TicketCreated	rodrigo.mariano@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-20 16:47:07.025
ab03f2d9-00fc-4355-a990-65c6441a7ca4	47	TicketCreated	rodrigo.mariano@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-20 17:25:57.076
32b95662-8edc-4a97-b5cf-9f3910215fc7	48	TicketCreated	luan.cardoso@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-20 20:43:54.331
721c3bea-b9c7-4a0f-a0db-72e210ee5bbb	49	TicketCreated	rodrigo.mariano@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-21 10:54:39.284
9751549d-14ad-4755-9149-acc13b7e65a8	50	TicketCreated	ana.santos@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-21 13:00:31.087
bfebb473-a58e-4ce2-bb34-bb7fae7593ff	51	TicketCreated	pedro.dickfeldt@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-21 13:10:44.426
dfa8e47e-66d5-4e62-876c-4b428a6f6eca	52	TicketCreated	rodrigo.mariano@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-21 13:20:46.655
07148c70-e914-4641-9f4a-18da6dc244f9	53	TicketCreated	ana.santos@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-21 15:02:39.344
8f3618ed-44cc-40ab-ac85-a8325ecabf49	54	TicketCreated	jessica.serafina@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-21 17:37:09.538
6cc721d5-e2fd-45a0-85dd-f1c0026289bb	55	TicketCreated	pedro.niza@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-21 19:32:22.628
c96b975f-f242-4727-8c5a-c781b7456523	56	TicketCreated	luan.cardoso@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-21 20:32:20.557
0f713d12-d9f9-43e5-a558-df3118ce3f90	57	TicketCreated	daniel.formigari@tmax.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-22 11:30:59.812
5d55b6f5-5250-47ad-8c7a-45d1fa6b52a0	58	TicketCreated	daniel.formigari@tmax.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-22 11:31:36.517
6c9795fd-e736-458d-81a4-fb25a50f580e	59	TicketCreated	daniel.formigari@tmax.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-22 11:33:34.041
2c782f80-f918-42e4-a61f-1beafb09c9d7	60	TicketCreated	daniel.formigari@tmax.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-22 13:40:05.574
6d7dee99-547d-4af9-864c-e68e6e612d55	61	TicketCreated	andrea.santos@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-22 13:56:04.668
b8cd5f19-b9ab-455e-9bba-5a8fdb9c2b8d	62	TicketCreated	iza.garcia@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-22 15:24:45.59
5a2febc4-2499-47d4-90ad-b14ac734956c	63	TicketCreated	rafael.toledo@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-22 17:01:35.946
cb6e7a74-a141-4f0c-b8c7-cf2bc7a5d268	64	TicketCreated	andre.silva@filtrosbrasil.com.br	Ação TicketCreated registrada pelo sistema	\N	\N	2026-07-22 17:34:01.615
\.


--
-- Data for Name: ticket_fields; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.ticket_fields (id, field_id, label, label_client, type, "default", visible, agent_req, agent_close, client_see, client_edit, client_req, options, active, created_at, updated_at) FROM stdin;
c3386f6d-2cd8-440c-8e5c-5cfed6ce382d	status	Status	Status	system	t	t	f	f	t	t	f	[]	t	2026-07-02 15:46:58.542804	2026-07-02 15:46:58.542804
89d6ee7e-dded-4660-9529-ec3783500c2f	prioridade	Prioridade	Prioridade	system	t	t	f	f	t	t	f	[]	t	2026-07-02 15:46:58.544548	2026-07-02 15:46:58.544548
b1d54e58-84fa-4dbb-bc57-562148be86c7	grupo	Grupo	Grupo	system	t	t	f	f	t	t	f	[]	t	2026-07-02 15:46:58.546375	2026-07-02 15:46:58.546375
d21e97c3-af01-492d-9a5b-be3b52fe9204	agente	Agente	Agente	system	t	t	f	f	t	t	f	[]	t	2026-07-02 15:46:58.548065	2026-07-02 15:46:58.548065
b17c390e-fde2-4b27-94a5-f21017f0b188	descricao	Descrição	Descrição	textarea	t	t	t	f	t	t	t	[]	t	2026-07-02 15:46:58.549716	2026-07-02 15:46:58.549716
71d47ede-3e76-4cd5-b937-e5150190acfc	assunto	Assunto	Título	text	t	t	t	t	t	t	t	[]	t	2026-07-02 15:46:58.539102	2026-07-02 15:46:58.539102
ce59a5a7-e04c-4666-9df3-19ddbd05bda3	tipo	Tipo	Tipo	dropdown	t	t	f	t	t	t	t	["Problemas com ToTvs / Ticket","Criação de usuário/TOTVS","Power BI/Problema","Instalação de Aplicativo/Software","Solicitação de Compra/Periféricos/Computador","Problema com a Internet","E-mails/Problema","Liberação de acesso/pasta","Manutenção de Maquina/Configuração","Impressoras e Scanners","Computador Lento/Travando","Problema com a VPN","Telefonia e Ramais","Problema com Site"]	t	2026-07-02 15:46:58.541071	2026-07-02 15:46:58.541071
\.


--
-- Data for Name: ticket_relationships; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.ticket_relationships (id, source_ticket_id, target_ticket_id, type, created_at) FROM stdin;
\.


--
-- Data for Name: tickets; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.tickets (id, contact_id, title, cat, prio, "desc", attachment_name, attachment_size, attachment_data, status, agent_id, "group", origin, closed, resolved, active, created_at, updated_at, first_response_deadline, resolution_deadline, first_replied_at, sla_first_response_status, sla_resolution_status, sla_paused, sla_paused_at, sla_first_response_alert_sent, sla_resolution_alert_sent) FROM stdin;
27	c69711d1-f0f2-4d0c-97c6-f17847c9bcfb	Suporte com assinatura da Operação SRM	Problema com Site	baixa	Suporte com assinatura de operação com parceiros.	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-09 13:17:34.543	2026-07-09 13:24:16.636	2026-07-09 21:17:34.543	2026-07-11 13:17:34.543	2026-07-09 13:23:35.794	completed	violated	f	\N	f	f
25	c69711d1-f0f2-4d0c-97c6-f17847c9bcfb	Instalação de Aplicativo	Impressoras e Scanners	baixa	Instalação do Aplicativo LightShot no notebook.	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-09 11:26:24.197	2026-07-09 13:17:59.146	2026-07-09 19:26:24.197	2026-07-11 11:26:24.197	2026-07-09 12:23:20.687	completed	violated	f	\N	f	f
21	2b7dd7ab-a33d-41d8-a56a-808fb05650cf	Faturamento PV 010866 - Não gera CBENEF	Problemas com ToTvs / Ticket	baixa	Preciso de ajuda para faturar um pedido que tem CBNEF porém não esta gerando o codigo	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-08 15:32:08.639	2026-07-20 13:37:09.92	2026-07-08 19:32:08.639	2026-07-09 15:32:08.639	\N	pending	violated	f	\N	f	f
10	2b7dd7ab-a33d-41d8-a56a-808fb05650cf	Ajuda para emitir uma nota com CBNEF	Problemas com ToTvs / Ticket	baixa	Preciso de ajuda para emitir uma NF com o CBENEF	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-03 18:57:51.309	2026-07-13 10:47:37.775	2026-07-03 22:57:51.309	2026-07-04 18:57:51.309	\N	pending	violated	f	\N	f	f
5	c3f5fad3-351f-42be-a83b-8a9b4f688ec2	Habilitação de pasta	Liberação de acesso/pasta	media	Solicito a habilitação de acesso à pasta da Qualidade.\r\n\r\nOBS: Antes eu tinha o acesso às pastas da Engenharia, Desenvolvimento de Produto e da Qualidade. Hoje estou só com a de Desenvolvimento de Produto (nomeada pra mim como "Desenho OP" )	\N	\N	\N	resolved	dec14925-4a08-46fb-8fd8-88e85f2370aa	\N	Portal	\N	\N	t	2026-07-03 12:46:26.269	2026-07-03 13:31:06.274	2026-07-03 14:46:26.269	2026-07-04 00:46:26.269	\N	pending	violated	f	\N	f	f
4	2b7dd7ab-a33d-41d8-a56a-808fb05650cf	NF com cancelamento não autorizado	Problemas com ToTvs / Ticket	baixa	Preciso de ajuda para solucionar uma nota fiscal que teve o cancelamento não autorizado pela Sefaz.	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-02 19:35:18.293	2026-07-13 10:47:53.828	2026-07-02 23:35:18.293	2026-07-03 19:35:18.293	\N	pending	violated	f	\N	f	f
24	3ec235e7-b271-404e-a547-e77f96805017	CUSTO - FRETE SOB COMPRAS	Problemas com ToTvs / Ticket	baixa	AJUSTE SISTÊMICOS PARA INCLUSÃO DOS CUSTOS DE FRETE PARA ENVIO DE ITENS DE INDUSTRIALIZAÇÃO DENTRO DA FORMAÇÃO DO PREÇO.	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-08 17:14:28.532	2026-07-08 17:14:28.532	2026-07-08 21:14:28.532	2026-07-09 17:14:28.532	\N	pending	pending	f	\N	f	f
29	c69711d1-f0f2-4d0c-97c6-f17847c9bcfb	Instalação do Chatbot e WatsApp	Instalação de Aplicativo/Software	baixa	Por gentileza solicito a instalação do chatbot e WatsApp no meu notebbok.	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-13 10:29:17.297	2026-07-13 17:36:04.957	2026-07-13 14:29:17.297	2026-07-14 10:29:17.297	2026-07-13 17:35:57.998	violated	violated	f	\N	f	f
28	3ec235e7-b271-404e-a547-e77f96805017	TP. OP. - BRINDES	Problemas com ToTvs / Ticket	baixa	Comercial passará a emitir NF de brindes para nossos representes. Precisamos tomar algumas ações para ajuste do sistema, e gostaria de marcar um meet para solicitar um apoio.	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-09 20:00:10.381	2026-07-09 20:00:10.381	2026-07-10 04:00:10.381	2026-07-11 20:00:10.381	\N	pending	pending	f	\N	f	f
26	2e12c2bd-eaa3-4b13-bd8d-f7cc22d600b7	Ajuste políticas comerciais Protheus	Problemas com ToTvs / Ticket	baixa	Precisamos que os campos de descontos do Protheus sejam ajustados com nova política comercial.\r\nDe acordo com a classificação do cliente no sistema (Pro+, Pro, Max, Premium), data de entrada do pedido e condição de pagamento devem ser aplicadas as regras de desconto do arquivo em anexo.	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-09 12:42:08.119	2026-07-09 12:42:08.119	2026-07-09 20:42:08.119	2026-07-11 12:42:08.119	\N	pending	pending	f	\N	f	f
20	9dca16ac-278b-4744-b54b-0ca0afbbfd21	Troca de Computador	Manutenção de Maquina/Configuração	baixa	- Gostaria de solicitar a troca do computador da Maria Eduarda do PCP pelo notebook branco que era da qualidade (Marinalva)\r\n- Configuração/treinamento do uso da VPN para trabalho remoto e acesso as pastas da rede.\r\n- Baixar app MaxCutt (para execução dos planos de cortes)	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-08 12:47:45.743	2026-07-13 14:39:33.166	2026-07-08 16:47:45.743	2026-07-09 12:47:45.743	2026-07-13 14:39:29.96	violated	violated	f	\N	f	f
49	14d6f44d-6f71-4e6e-8187-2597c49835d5	Acesso ao BI	Power BI/Problema	baixa	Acessar o BI	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-21 10:54:39.275	2026-07-21 12:43:55.419	2026-07-21 14:54:39.275	2026-07-22 10:54:39.275	2026-07-21 11:05:13.534	completed	violated	f	\N	f	f
16	3ec235e7-b271-404e-a547-e77f96805017	ORIENTAÇÃO - CUSTO INDUSTRIALIZAÇÃO	Problemas com ToTvs / Ticket	baixa	Preciso de orientação sobre como o PROTHEUS opera e agrega alguns custos de industrialização, antes de faturarmos novos produtos.	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-08 10:48:14.419	2026-07-13 10:47:20.012	2026-07-08 14:48:14.419	2026-07-09 10:48:14.419	\N	pending	violated	f	\N	f	f
8	7a73e343-3746-433d-8dd5-5c36f5e66b4e	Bosch	Impressoras e Scanners	baixa	problema com etiqueta da bosch	\N	\N	\N	resolved	dec14925-4a08-46fb-8fd8-88e85f2370aa	\N	Portal	\N	\N	t	2026-07-03 17:40:47.203	2026-07-03 18:02:17.293	2026-07-03 21:40:47.203	2026-07-04 17:40:47.203	\N	pending	violated	f	\N	f	f
23	108dff22-c70e-4ba6-be40-cd8e0fa77b15	jsadm	Problema com Site	baixa	Lentidão e telas desconfiguradas	\N	\N	\N	resolved	7c7ab218-a6d3-4a8e-8da8-e8da6f5c7ce3	\N	Portal	\N	\N	t	2026-07-08 15:56:45.702	2026-07-13 18:11:36.094	2026-07-08 23:56:45.702	2026-07-10 15:56:45.702	2026-07-08 18:08:34.373	completed	violated	f	\N	f	f
15	c69711d1-f0f2-4d0c-97c6-f17847c9bcfb	Acesso VPN	Problema com a VPN	baixa	Por gentileza solicito o acesso á VPN.	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Agente	\N	\N	t	2026-07-07 20:50:33.422	2026-07-08 11:14:57.521	2026-07-08 00:50:33.422	2026-07-08 20:50:33.422	\N	pending	violated	f	\N	f	f
48	2e12c2bd-eaa3-4b13-bd8d-f7cc22d600b7	Problemas para incluir itens no pedido	Problemas com ToTvs / Ticket	baixa	Estou tentando incluir 2 pedidos, porém esta retornando a mensagem em anexo.\r\nSegue logo abaixo os cod dos clientes e as referencias dos produtos que estamos tentando incluir nos pedidos.\r\n\r\nCod 001945 - AUTOMOB: TR013, TR1182 e TR1264F\r\n\r\nCod 001944 - AUTOMOB: TT013 e TT1264F	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-20 20:43:54.318	2026-07-21 16:25:52.694	2026-07-21 00:43:54.318	2026-07-21 20:43:54.318	\N	pending	violated	f	\N	f	f
13	661f9212-3684-446c-bfc5-cdaacba4e99d	shodo	Problema com Site	baixa	preciso instalar o assinador shodo: https://peticionamento.prt15.mpt.mp.br/login#	\N	\N	\N	resolved	7c7ab218-a6d3-4a8e-8da8-e8da6f5c7ce3	\N	Portal	\N	\N	t	2026-07-07 20:11:54.687	2026-07-15 18:39:32.741	2026-07-08 04:11:54.687	2026-07-09 20:11:54.687	2026-07-08 15:45:26.988	violated	violated	f	\N	f	f
14	c69711d1-f0f2-4d0c-97c6-f17847c9bcfb	Mudança de Mesa e Transferência de Máquinas	Manutenção de Maquina/Configuração	baixa	Bom dia, tudo bem? por gentileza trocar as máquinas, no caso utilizarei o Notebook da Adriana e também haverá a troca de mesa.	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Agente	\N	\N	t	2026-07-07 20:49:39.312	2026-07-08 11:12:48.516	2026-07-08 00:49:39.312	2026-07-08 20:49:39.312	\N	pending	violated	f	\N	f	f
17	3ec235e7-b271-404e-a547-e77f96805017	FCI	Problemas com ToTvs / Ticket	baixa	Precisamos incluir o protocolo da FCI para NF's de venda de produto de industrialização composto com matéria prima importada.	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-08 12:05:47.168	2026-07-08 12:05:47.168	2026-07-08 16:05:47.168	2026-07-09 12:05:47.168	\N	pending	pending	f	\N	f	f
18	9dca16ac-278b-4744-b54b-0ca0afbbfd21	Prioridades (OPs TOTVS)	Impressoras e Scanners	baixa	Estamos importando as prioridades para as OPs abertas no TOTVs mas  o sistema não está salvando as novas prioridades nas OPs.\r\nem anexo estou enviando o print da tela no TOTVs onde vemos que as prioridades estão como 500 sendo que o outro print mostra qual deveria ser as prioridades dessas OPs no arquivo de importação.	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	\N	Portal	\N	\N	t	2026-07-08 12:38:23.376	2026-07-08 14:54:35.798	2026-07-08 16:38:23.376	2026-07-09 12:38:23.376	\N	pending	violated	f	\N	f	f
45	9ccaaae3-2d3b-4b77-af15-a334c6d01a22	TV sala de treinamento	Manutenção de Maquina/Configuração	baixa	TV da sala de treinamento não está ligando e está com o cabo HDMI com mau contato	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-20 13:49:09.734	2026-07-20 14:43:57.977	2026-07-20 17:49:09.734	2026-07-21 13:49:09.734	2026-07-20 14:42:58.371	completed	violated	f	\N	f	f
31	c3f5fad3-351f-42be-a83b-8a9b4f688ec2	Habilitar campo "Referência" no cadastro de produto para Tipo = 45	Problemas com ToTvs / Ticket	baixa	Criamos recentemente o Tipo 45 para os kits, e após fazer os cadastros de produto reparei que quando uso o Tipo 45 o sistema não habilita o campo "Referência". Para o Tipo 50 usado normalmente ele habilita o campo.	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-13 14:13:31.902	2026-07-14 13:52:23.021	2026-07-13 18:13:31.902	2026-07-14 14:13:31.902	\N	pending	violated	f	\N	f	f
43	2107549a-425b-4986-8add-da07e2d53cdc	Troca de e-mail, licença limitada.	Problema com Site	baixa	Antigamente usava o e-mail sarah.almeida, fizemos a troca para o e-mail sarah.olanda, porém meu acesso ao computador continua sendo no Sarah Almeida. Agora desativou minha licença e não estou conseguindo usar o Excel por exemplo.  Pode me ajudar?	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-20 11:14:45.923	2026-07-20 12:33:45.394	2026-07-20 15:14:45.923	2026-07-21 11:14:45.923	2026-07-20 11:39:21.697	completed	violated	f	\N	f	f
40	9ccaaae3-2d3b-4b77-af15-a334c6d01a22	Instalação do PC da Portaria	Manutenção de Maquina/Configuração	baixa	Bom dia, \r\nSolicito a instalação do computador da portaria.	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-16 14:40:31.551	2026-07-16 17:49:57.154	2026-07-16 18:40:31.551	2026-07-17 14:40:31.551	2026-07-16 16:34:07.7	completed	violated	f	\N	f	f
19	9dca16ac-278b-4744-b54b-0ca0afbbfd21	Necessidade de Materias TOTVs	Problemas com ToTvs / Ticket	baixa	estamos utilizando a ferramenta de "programação semanal" para gerar a lista de necessidade de materiais para as semanas futuras. Porém o TOTVs trava toda vez que fazemos  mais de 1 explosão.\r\nEX: gerei a necessidade de materiais da semana W29 e gerou o arquivo normalmente, porém após gerar esse arquivo, quis gerar o arquivo da necessidade da W30 e ai não gera e o TOTVs trava. Para que ele gere um segundo arquivo, tenho que fechar o TOTVs manualmente, reiniciar o notebook e tentar gerar o arquivo novamente.\r\n\r\nJá testamos isso diversas vezes e todas as vezes acontece desta forma.	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-08 12:43:32.425	2026-07-08 12:43:32.425	2026-07-08 16:43:32.425	2026-07-09 12:43:32.425	\N	pending	pending	f	\N	f	f
47	14d6f44d-6f71-4e6e-8187-2597c49835d5	Ambiente 21 - Resultados	Problemas com ToTvs / Ticket	baixa	Na tela de resultados (ambiente 21 > resultados) tem itens parados de 2023. Por ser muito antigo, gostaria de excluir eles dessa tela, assim facilitará filtrar somente os itens pendentes (recentes).	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-20 17:25:57.066	2026-07-20 17:25:57.066	2026-07-20 21:25:57.066	2026-07-21 17:25:57.066	\N	pending	pending	f	\N	f	f
33	2b7dd7ab-a33d-41d8-a56a-808fb05650cf	Acesso E-mail do Financeiro	E-mails/Problema	baixa	Preciso de acesso no e-mail do financeiro	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-13 17:52:12.915	2026-07-13 18:47:21.435	2026-07-13 21:52:12.915	2026-07-14 17:52:12.915	2026-07-13 18:10:36.346	completed	violated	f	\N	f	f
41	14d6f44d-6f71-4e6e-8187-2597c49835d5	Liberação de itens para inspeção filial03	Problemas com ToTvs / Ticket	baixa	Estou fazendo a liberação dos itens no Ambiente 21 > Filial 03 > Resultados\r\n \r\nE tem um campo obrigatório para preenchimento - Ensaiador. Mas não tem opções dos nomes só tem o nome do Pedro. Por favor, incluir o meu usuário como ensaiador.	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-16 15:23:12.141	2026-07-20 12:53:56.391	2026-07-16 19:23:12.141	2026-07-17 15:23:12.141	\N	pending	violated	f	\N	f	f
46	14d6f44d-6f71-4e6e-8187-2597c49835d5	Incluir e-mail no grupo de Laudos	E-mails/Problema	baixa	Por favor, incluir o meu e-mail (rodrigo.mariano) no grupo de e-mail: Laudos@filtrosbrasil.com.br\r\nPreciso para acompanhar o recebimentos dos certificados de análises (laudos) dos fornecedores.\r\n\r\nObrigado!	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-20 16:47:07.017	2026-07-20 17:18:29.584	2026-07-20 20:47:07.017	2026-07-21 16:47:07.017	2026-07-20 17:03:06.057	completed	violated	f	\N	f	f
44	d4bca182-30c0-4b6d-8799-8c6013827d82	Acesso pastas da rede	Liberação de acesso/pasta	baixa	Estou sem acesso as pastas da rede de etiqueta e desenho que submeto para o TOTVS.	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-20 12:43:55.886	2026-07-20 14:42:31.757	2026-07-20 16:43:55.886	2026-07-21 12:43:55.886	2026-07-20 13:04:32.929	completed	violated	f	\N	f	f
38	dba0145e-6802-4c41-bd69-2591259e15e7	Ajuste de pedido	Problemas com ToTvs / Ticket	baixa	Preciso tirar 18 peças do EAFB027 -  Do pedido 310742\r\neliminar a caixa 44 \r\nCliente: LACERDA DISTRIBUIDORA	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-15 19:08:42.876	2026-07-20 12:54:37.96	2026-07-15 23:08:42.876	2026-07-16 19:08:42.876	\N	pending	violated	f	\N	f	f
39	3ec235e7-b271-404e-a547-e77f96805017	ESTORNO DO CQ	Problemas com ToTvs / Ticket	baixa	Estamos precisando urgentemente estornar um saldo do CQ, mas não estamos conseguindo.	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-16 11:18:39.444	2026-07-20 12:54:14.729	2026-07-16 15:18:39.444	2026-07-17 11:18:39.444	\N	pending	violated	f	\N	f	f
36	c69711d1-f0f2-4d0c-97c6-f17847c9bcfb	Acesso ao Banco do Brasil	Problema com Site	baixa	Dificuldades para acessar o Banco do Brasil.	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-15 12:59:51.474	2026-07-15 13:25:38.468	2026-07-15 16:59:51.474	2026-07-16 12:59:51.474	2026-07-15 13:24:48.821	completed	violated	f	\N	f	f
30	2e12c2bd-eaa3-4b13-bd8d-f7cc22d600b7	Subida de novas tabelas de Preço	Problemas com ToTvs / Ticket	baixa	Precisamos subir novas tabelas de preço no sistema, segue em anexo as novas tabelas.	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-13 12:19:19.412	2026-07-14 11:49:05.843	2026-07-13 16:19:19.412	2026-07-14 12:19:19.412	\N	pending	violated	f	\N	f	f
37	2b7dd7ab-a33d-41d8-a56a-808fb05650cf	Erro transmissão - Rejeição 610	Problemas com ToTvs / Ticket	baixa	Preciso de ajuda para faturar uma NF que esta com rejeição 610	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-15 18:30:19.127	2026-07-20 12:54:54.941	2026-07-15 22:30:19.127	2026-07-16 18:30:19.127	\N	pending	violated	f	\N	f	f
35	90ad1d37-aadc-450b-8b2f-ac8b9ac4099d	E-saj	Problema com Site	baixa	Ao tentar visualizar os autos aparece a mensagem que não foi possível executar a operação	\N	\N	\N	open	7c7ab218-a6d3-4a8e-8da8-e8da6f5c7ce3	\N	Portal	\N	\N	t	2026-07-14 16:26:56.805	2026-07-15 11:24:12.302	2026-07-15 00:26:56.805	2026-07-16 16:26:56.805	2026-07-15 11:24:14.53	violated	pending	f	\N	f	f
32	90ad1d37-aadc-450b-8b2f-ac8b9ac4099d	Arquivados do e-mail	E-mails/Problema	baixa	Bom dia! Estou tendo o problema de alguns e-mails meus estarem indo para "arquivados" e quando procuro essa opção de "e-mails arquivados" no e-mail não consigo encontrar.	\N	\N	\N	progress	7c7ab218-a6d3-4a8e-8da8-e8da6f5c7ce3	\N	Portal	\N	\N	t	2026-07-13 14:26:44.643	2026-07-17 19:25:50.374	2026-07-13 22:26:44.643	2026-07-15 14:26:44.643	2026-07-13 16:31:51.16	completed	pending	f	\N	f	f
42	3ec235e7-b271-404e-a547-e77f96805017	RETORNO - REMESSA PARA DEMONSTRAÇÃO	Problemas com ToTvs / Ticket	baixa	Estou com problemas para retornar uma NF de demonstração.	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-17 17:30:36.1	2026-07-21 16:26:38.914	2026-07-17 21:30:36.1	2026-07-18 17:30:36.1	\N	pending	violated	f	\N	f	f
34	2e12c2bd-eaa3-4b13-bd8d-f7cc22d600b7	Realizar De-para	Problemas com ToTvs / Ticket	baixa	Precisamos que seja realizado um DE-PARA dos clientes que utilizam as tabelas de preço antigas para as novas tabelas que foram importadas no sistema.\r\n\r\nTabela Antiga -------->Tabela nova\r\nCod 221- Tabela Base 18% -----------> Cod 295 Tabela 2026 Base 18%\r\nCod 222 - Tabela Base 12% ----------->Cod 298 Tabela 2026 Base 12% \r\nCod 223- Tabela Base 7% -----------> Cod 294 Tabela 2026 Base 7%\r\n\r\nCod  261- Tabela 18% Pro+ ----------> Cod 296 Tabela 2026 18% Pro+\r\nCod 244 - Tabela 12% Pro+ ---------->Cod 299 Tabela 2026 12% Pro+\r\nCod  247 - Tabela 7% Pro+ -----------> Cod 297 Tabela 2026 7% Pro+	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-14 15:37:16.974	2026-07-17 11:07:28.467	2026-07-14 19:37:16.974	2026-07-15 15:37:16.974	\N	pending	violated	f	\N	f	f
53	2b7dd7ab-a33d-41d8-a56a-808fb05650cf	Retorno NF com Cbenef	Problemas com ToTvs / Ticket	baixa	Preciso de ajuda para retornar uma nota com cbenef, mesmo fazendo o cadastro do produto, não consigo faturar	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-21 15:02:39.336	2026-07-21 15:02:39.336	2026-07-21 19:02:39.336	2026-07-22 15:02:39.336	\N	pending	pending	f	\N	f	f
64	3ec235e7-b271-404e-a547-e77f96805017	ENTENDIMENTO - FATURAMENTO OP. INDUSTRIALIZAÇÃO	Problemas com ToTvs / Ticket	baixa	Identificamos divergencias fiscais nas nossas emissões de NF de industrialização. E gostaria de agendar um horário com vocês para expor nossas necessidades sistemicas, em relação a vinculação de NF's original, estoque em saldo de poder de 3º e pedidos de venda/OP.\r\n\r\nPor se tratar de uma operação recorrente, precisamos fazer esses ajustes o mais breve possível. Para garantir que não haja paralização de nossas operações.	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-22 17:34:01.604	2026-07-22 17:34:01.604	2026-07-22 21:34:01.604	2026-07-23 17:34:01.604	\N	pending	pending	f	\N	f	f
56	2e12c2bd-eaa3-4b13-bd8d-f7cc22d600b7	Pedido 320782 - Valor incorreto	Problemas com ToTvs / Ticket	baixa	Olá Roberta,\r\n\r\nO pedido 320782 acabou sendo faturado com valor incorreto e precisava corrigir para que seja faturado corretamente.\r\nGostaria de saber se é possível realizar alguma amarração para aproveitar a separação que ja foi realizada pelo pessoal da expedição.\r\n\r\nFico no aguardo	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-21 20:32:20.543	2026-07-21 20:32:20.543	2026-07-22 00:32:20.543	2026-07-22 20:32:20.543	\N	pending	pending	f	\N	f	f
55	9dca16ac-278b-4744-b54b-0ca0afbbfd21	Memória Ram	Solicitação de Compra/Periféricos/Computador	baixa	dificuldade na criação de BIs, explosão de materiais em sistema e travamento do computador.\r\nAcionei a Roberta para comentar sobre o travamento da máquina e por conta que o sistema não estava gerando alguns relatórios de necessidade de materiais e ela fez alguns testes no sistema e na minha máquina e ela identificou que se deve ao uso de memória ram do notebook, com isso, o ideal seria acrescentar um novo pente de 8gb para sanar esses gargalos de memória.	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-21 19:32:22.616	2026-07-22 11:57:16.102	2026-07-21 23:32:22.616	2026-07-22 19:32:22.616	2026-07-22 10:58:30.185	violated	completed	f	\N	f	f
63	2d8777f2-9308-49b9-abf4-e5266fc8ff89	LIBERACAO NF	Problemas com ToTvs / Ticket	baixa	Realizar melhoria no sistema para que a liberacao de documentos de entrada que ficam bloqueados por divergencia de preço/quantidade seja realizada pelo usuario que aprovou o pedido de compra.	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-22 17:01:35.935	2026-07-22 17:01:35.935	2026-07-22 21:01:35.935	2026-07-23 17:01:35.935	\N	pending	pending	f	\N	f	f
62	ca0bd0b7-957f-4c37-9cbe-769ade0e4578	Solicitação de compras anexo Totvs	Problemas com ToTvs / Ticket	baixa	estou com problema com anexo do orçamento.	\N	\N	\N	resolved	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-22 15:24:45.578	2026-07-22 17:19:24.39	2026-07-22 19:24:45.578	2026-07-23 15:24:45.578	2026-07-22 17:19:18.222	completed	completed	f	\N	f	f
61	a1ca7d5c-c916-47e8-889d-f242e6a808c2	Faturar pedido com erro	Problemas com ToTvs / Ticket	baixa	Fazer a amarração do pedido anterior com problema a nova OS gerada pelo comercial.	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-22 13:56:04.659	2026-07-22 13:56:50.162	2026-07-22 17:56:04.659	2026-07-23 13:56:04.659	\N	pending	pending	f	\N	f	f
60	20914f14-538a-4833-9745-d1df4ef9f0fa	Monitor desligando	Manutenção de Maquina/Configuração	media	monitor está desligando apos mover a tela	\N	\N	\N	resolved	\N	\N	Agente	\N	\N	t	2026-07-22 13:40:05.557	2026-07-22 13:40:05.571	2026-07-22 17:40:05.557	2026-07-23 13:40:05.557	2026-07-22 13:40:05.566	completed	completed	f	\N	f	f
54	1aa76ed9-a183-49c3-b364-49ca9f7146cb	Criar E-mail Genérico para COMEX	E-mails/Problema	baixa	Por favor, criar o email para o Depto de Comercio Exterior como e disponibilizar o acesso no meu outlook:\r\n\r\ncomex@filtrosbrasil.com.br	\N	\N	\N	resolved	0ed274e8-c7b8-4890-863a-c13bed836a92	\N	Portal	\N	\N	t	2026-07-21 17:37:09.524	2026-07-21 17:46:35.308	2026-07-21 21:37:09.524	2026-07-22 17:37:09.524	2026-07-21 17:45:42.544	completed	completed	f	\N	f	f
52	14d6f44d-6f71-4e6e-8187-2597c49835d5	TOTVS - Ambiente 10 - Parâmetros dos Processos	Impressoras e Scanners	baixa	Revisar no TOTVS > Ambiente 10 > Parâmetros de Recursos. Deve ser obrigatório o preenchimento na Produção não sendo permitido seguir o processo sem finalizar o preenchimento de todos os parâmetros.	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	\N	Portal	\N	\N	t	2026-07-21 13:20:46.646	2026-07-21 17:03:15.709	2026-07-21 17:20:46.646	2026-07-22 13:20:46.646	2026-07-21 14:31:36.739	completed	pending	f	\N	f	f
51	c3f5fad3-351f-42be-a83b-8a9b4f688ec2	Bloqueio de acessos - Cadastro de Produtos	Problemas com ToTvs / Ticket	baixa	Solicitamos o bloqueio de todos os acessos ao cadastro de produto no TOTVS, permitindo somente a Engenharia (Pedro Dickfeldt, Rafael Delaqua e Arthur Amorim) e a diretoria (Denis, Raquel e Victor).\r\n\r\nConforme email enviado pelo Rafael, tivemos produtos não aptos sendo colocados em pedidos de venda.	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-21 13:10:44.417	2026-07-21 13:10:44.417	2026-07-21 17:10:44.417	2026-07-22 13:10:44.417	\N	pending	pending	f	\N	f	f
50	2b7dd7ab-a33d-41d8-a56a-808fb05650cf	Amarração TES Inteligente	Problemas com ToTvs / Ticket	baixa	Preciso de ajuda para fazer uma amarração de TES inteligente	\N	\N	\N	open	4b70d023-3b3e-4aec-af9b-5e5cec7c14bb	MASTERSAE	Portal	\N	\N	t	2026-07-21 13:00:31.078	2026-07-21 13:00:31.078	2026-07-21 17:00:31.078	2026-07-22 13:00:31.078	\N	pending	pending	f	\N	f	f
59	78c496a1-1ba2-4dee-b255-202f4fd25848	Pasta não está acessivel	Liberação de acesso/pasta	baixa	quando abro a  planilha ela está travada	\N	\N	\N	resolved	\N	\N	Agente	\N	\N	t	2026-07-22 11:33:34.029	2026-07-22 11:33:34.039	2026-07-22 19:33:34.029	2026-07-24 11:33:34.029	2026-07-22 11:33:34.035	completed	completed	f	\N	f	f
58	20914f14-538a-4833-9745-d1df4ef9f0fa	Estamos sem sistema e sim internet	Problema com a Internet	urgente	Estamos sem conexão	\N	\N	\N	resolved	\N	\N	Agente	\N	\N	t	2026-07-22 11:31:36.493	2026-07-22 11:31:36.514	2026-07-22 12:01:36.493	2026-07-22 13:31:36.493	2026-07-22 11:31:36.51	completed	violated	f	\N	f	f
57	57f3d28d-f837-4eab-a8d9-42d4605f8b5a	Preciso do Adobe PDF	Instalação de Aplicativo/Software	baixa	instalação adobe pdf	\N	\N	\N	resolved	\N	\N	Agente	\N	\N	t	2026-07-22 11:30:59.798	2026-07-22 11:30:59.809	2026-07-22 19:30:59.798	2026-07-24 11:30:59.798	2026-07-22 11:30:59.806	completed	completed	f	\N	f	f
\.


--
-- Data for Name: user_sessions; Type: TABLE DATA; Schema: public; Owner: tmaxadmin
--

COPY public.user_sessions (id, sid, email, user_type, ip, browser, os, city, last_access, active) FROM stdin;
\.


--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE SET; Schema: drizzle; Owner: tmaxadmin
--

SELECT pg_catalog.setval('drizzle.__drizzle_migrations_id_seq', 6, true);


--
-- Name: ticket_attachments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: tmaxadmin
--

SELECT pg_catalog.setval('public.ticket_attachments_id_seq', 20, true);


--
-- Name: tickets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: tmaxadmin
--

SELECT pg_catalog.setval('public.tickets_id_seq', 64, true);


--
-- Name: __drizzle_migrations __drizzle_migrations_pkey; Type: CONSTRAINT; Schema: drizzle; Owner: tmaxadmin
--

ALTER TABLE ONLY drizzle.__drizzle_migrations
    ADD CONSTRAINT __drizzle_migrations_pkey PRIMARY KEY (id);


--
-- Name: agents agents_email_unique; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.agents
    ADD CONSTRAINT agents_email_unique UNIQUE (email);


--
-- Name: agents agents_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.agents
    ADD CONSTRAINT agents_pkey PRIMARY KEY (id);


--
-- Name: articles articles_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.articles
    ADD CONSTRAINT articles_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: brand brand_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.brand
    ADD CONSTRAINT brand_pkey PRIMARY KEY (id);


--
-- Name: categories_by_company categories_by_company_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.categories_by_company
    ADD CONSTRAINT categories_by_company_pkey PRIMARY KEY (id);


--
-- Name: categories categories_name_unique; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_name_unique UNIQUE (name);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: companies companies_name_unique; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_name_unique UNIQUE (name);


--
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (id);


--
-- Name: company_categories company_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.company_categories
    ADD CONSTRAINT company_categories_pkey PRIMARY KEY (id);


--
-- Name: contacts contacts_email_unique; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.contacts
    ADD CONSTRAINT contacts_email_unique UNIQUE (email);


--
-- Name: contacts contacts_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.contacts
    ADD CONSTRAINT contacts_pkey PRIMARY KEY (id);


--
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- Name: groups groups_name_unique; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT groups_name_unique UNIQUE (name);


--
-- Name: groups groups_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT groups_pkey PRIMARY KEY (id);


--
-- Name: notif_settings notif_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.notif_settings
    ADD CONSTRAINT notif_settings_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_token_unique; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_token_unique UNIQUE (token);


--
-- Name: replies replies_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.replies
    ADD CONSTRAINT replies_pkey PRIMARY KEY (id);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (sid);


--
-- Name: slas slas_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.slas
    ADD CONSTRAINT slas_pkey PRIMARY KEY (id);


--
-- Name: templates templates_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.templates
    ADD CONSTRAINT templates_pkey PRIMARY KEY (id);


--
-- Name: ticket_approvals ticket_approvals_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_approvals
    ADD CONSTRAINT ticket_approvals_pkey PRIMARY KEY (id);


--
-- Name: ticket_attachments ticket_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_attachments
    ADD CONSTRAINT ticket_attachments_pkey PRIMARY KEY (id);


--
-- Name: ticket_events ticket_events_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_events
    ADD CONSTRAINT ticket_events_pkey PRIMARY KEY (id);


--
-- Name: ticket_fields ticket_fields_field_id_unique; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_fields
    ADD CONSTRAINT ticket_fields_field_id_unique UNIQUE (field_id);


--
-- Name: ticket_fields ticket_fields_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_fields
    ADD CONSTRAINT ticket_fields_pkey PRIMARY KEY (id);


--
-- Name: ticket_relationships ticket_relationships_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_relationships
    ADD CONSTRAINT ticket_relationships_pkey PRIMARY KEY (id);


--
-- Name: tickets tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (id);


--
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- Name: user_sessions user_sessions_sid_unique; Type: CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_sid_unique UNIQUE (sid);


--
-- Name: IDX_session_expire; Type: INDEX; Schema: public; Owner: tmaxadmin
--

CREATE INDEX "IDX_session_expire" ON public.session USING btree (expire);


--
-- Name: slas_company_prio_idx; Type: INDEX; Schema: public; Owner: tmaxadmin
--

CREATE INDEX slas_company_prio_idx ON public.slas USING btree (company_id, prio);


--
-- Name: ticket_events_ticket_id_idx; Type: INDEX; Schema: public; Owner: tmaxadmin
--

CREATE INDEX ticket_events_ticket_id_idx ON public.ticket_events USING btree (ticket_id);


--
-- Name: tickets_agent_id_idx; Type: INDEX; Schema: public; Owner: tmaxadmin
--

CREATE INDEX tickets_agent_id_idx ON public.tickets USING btree (agent_id);


--
-- Name: tickets_contact_id_idx; Type: INDEX; Schema: public; Owner: tmaxadmin
--

CREATE INDEX tickets_contact_id_idx ON public.tickets USING btree (contact_id);


--
-- Name: tickets_created_at_idx; Type: INDEX; Schema: public; Owner: tmaxadmin
--

CREATE INDEX tickets_created_at_idx ON public.tickets USING btree (created_at);


--
-- Name: tickets_status_idx; Type: INDEX; Schema: public; Owner: tmaxadmin
--

CREATE INDEX tickets_status_idx ON public.tickets USING btree (status);


--
-- Name: company_categories company_categories_category_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.company_categories
    ADD CONSTRAINT company_categories_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE CASCADE;


--
-- Name: company_categories company_categories_company_id_companies_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.company_categories
    ADD CONSTRAINT company_categories_company_id_companies_id_fk FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: departments departments_company_id_companies_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_company_id_companies_id_fk FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: replies replies_ticket_id_tickets_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.replies
    ADD CONSTRAINT replies_ticket_id_tickets_id_fk FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;


--
-- Name: slas slas_company_id_companies_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.slas
    ADD CONSTRAINT slas_company_id_companies_id_fk FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;


--
-- Name: ticket_approvals ticket_approvals_ticket_id_tickets_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_approvals
    ADD CONSTRAINT ticket_approvals_ticket_id_tickets_id_fk FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;


--
-- Name: ticket_attachments ticket_attachments_ticket_id_tickets_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_attachments
    ADD CONSTRAINT ticket_attachments_ticket_id_tickets_id_fk FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;


--
-- Name: ticket_events ticket_events_ticket_id_tickets_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_events
    ADD CONSTRAINT ticket_events_ticket_id_tickets_id_fk FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;


--
-- Name: ticket_relationships ticket_relationships_source_ticket_id_tickets_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_relationships
    ADD CONSTRAINT ticket_relationships_source_ticket_id_tickets_id_fk FOREIGN KEY (source_ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;


--
-- Name: ticket_relationships ticket_relationships_target_ticket_id_tickets_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.ticket_relationships
    ADD CONSTRAINT ticket_relationships_target_ticket_id_tickets_id_fk FOREIGN KEY (target_ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;


--
-- Name: tickets tickets_agent_id_agents_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_agent_id_agents_id_fk FOREIGN KEY (agent_id) REFERENCES public.agents(id);


--
-- Name: tickets tickets_contact_id_contacts_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: tmaxadmin
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_contact_id_contacts_id_fk FOREIGN KEY (contact_id) REFERENCES public.contacts(id);


--
-- PostgreSQL database dump complete
--

\unrestrict bfB0efnLvWUJvmdBoPbTVOvAxbkmGbbriNhL9zHlCeCqllvSrryOoLTIxMT8YUi

