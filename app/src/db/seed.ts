import * as dotenv from 'dotenv';
dotenv.config();

import bcrypt from 'bcrypt';

import { db, pool } from './index.ts';
import {
  companies,
  groups,
  categories,
  companyCategories,
  categoriesByCompany,
  agents,
  contacts,
  ticketFields,
  brand,
  notifSettings,
  slas,
} from './schema.ts';
import { eq, and, isNull } from 'drizzle-orm';

async function seed() {
  console.log('Starting seed process...');

  try {
    // 1. Seed Companies
    console.log('Seeding companies...');
    const defaultCompanies = [
      'Tmax Tecnologia',
      'Filtros Brasil',
      '1º Tabelião',
      'Saeki',
      'Cosbrasil',
    ];

    const companyMap: Record<string, string> = {};

    for (const compName of defaultCompanies) {
      const existing = await db
        .select()
        .from(companies)
        .where(eq(companies.name, compName));

      if (existing.length === 0) {
        const [inserted] = await db
          .insert(companies)
          .values({ name: compName, active: true })
          .returning();
        companyMap[compName] = inserted.id;
        console.log(`Company "${compName}" inserted.`);
      } else {
        companyMap[compName] = existing[0].id;
        console.log(`Company "${compName}" already exists.`);
      }
    }

    // 2. Seed Groups
    console.log('Seeding groups...');
    const defaultGroups = [
      'Administradores',
      'Agentes',
      'Supervisores',
      'Usuários',
      'TMAX',
      'MASTERSAE',
    ];

    for (const groupName of defaultGroups) {
      const existing = await db
        .select()
        .from(groups)
        .where(eq(groups.name, groupName));

      if (existing.length === 0) {
        await db.insert(groups).values({ name: groupName, active: true });
        console.log(`Group "${groupName}" inserted.`);
      } else {
        console.log(`Group "${groupName}" already exists.`);
      }
    }

    // 3. Seed Categories
    console.log('Seeding categories...');
    const defaultCategories = [
      'Problemas com ToTvs / Ticket',
      'Criação de usuário/TOTVS',
      'Power BI/Problema',
      'Instalação de Aplicativo/Software',
      'Solicitação de Compra/Periféricos/Computador',
      'Problema com a Internet',
      'E-mails/Problema',
      'Liberação de acesso/pasta',
      'Manutenção de Maquina/Configuração',
      'Impressoras e Scanners',
      'Computador Lento/Travando',
      'Problema com a VPN',
      'Telefonia e Ramais',
      'Problema com Site',
      'teste teste',
      // Extras for compatibility
      'Instalação de Aplicativo / Software',
      'Instalação de Impressora',
      'Problema com site',
      'Problema com a internet',
      'Instalação de Aplicativo/Sotware',
      'Problema com Certificado Digital',
      'Problema com o computador',
      'Problema com Pacote Office',
      'Problema com internet'
    ];

    const categoryMap: Record<string, string> = {};

    for (const catName of defaultCategories) {
      const existing = await db
        .select()
        .from(categories)
        .where(eq(categories.name, catName));

      if (existing.length === 0) {
        const [inserted] = await db
          .insert(categories)
          .values({ name: catName, active: true })
          .returning();
        categoryMap[catName] = inserted.id;
        console.log(`Category "${catName}" inserted.`);
      } else {
        categoryMap[catName] = existing[0].id;
        console.log(`Category "${catName}" already exists.`);
      }
    }

    // 4. Seed Company Categories Mapping (Legacy & Relational)
    console.log('Seeding company category associations...');
    const compCats: Record<string, string[]> = {
      'Filtros Brasil': [
        'Problemas com ToTvs / Ticket',
        'Criação de usuário/TOTVS',
        'Power BI/Problema',
        'Instalação de Aplicativo/Software',
        'Solicitação de Compra/Periféricos/Computador',
        'Problema com a Internet',
        'E-mails/Problema',
        'Liberação de acesso/pasta',
        'Manutenção de Maquina/Configuração',
        'Impressoras e Scanners',
        'Computador Lento/Travando',
        'Problema com a VPN',
        'Telefonia e Ramais',
        'Problema com Site',
      ],
      '1º Tabelião': [
        'Instalação de Aplicativo / Software',
        'Instalação de Impressora',
        'Problema com site',
        'Problema com a internet',
      ],
      'Saeki': [
        'Instalação de Aplicativo/Sotware',
        'Problema com Certificado Digital',
        'Problema com site',
        'Problema com o computador',
      ],
      'Cosbrasil': [
        'Instalação de Impressora',
        'Instalação de Aplicativo/Software',
        'Problema com Pacote Office',
        'Problema com site',
        'Problema com internet',
      ],
      'Tmax Tecnologia': [
        'Problemas com ToTvs / Ticket',
        'Criação de usuário/TOTVS',
        'Power BI/Problema',
        'Instalação de Aplicativo/Software',
        'Problema com a Internet',
        'E-mails/Problema',
      ]
    };

    for (const companyName of Object.keys(compCats)) {
      const catsForCompany = compCats[companyName];
      
      // Look up company directly from the database by name to get the absolute correct ID
      const compRecord = await db
        .select()
        .from(companies)
        .where(eq(companies.name, companyName))
        .limit(1);

      if (compRecord.length === 0) {
        console.warn(`Company "${companyName}" not found in database.`);
        continue;
      }
      const companyId = compRecord[0].id;

      for (const catName of catsForCompany) {
        // Look up category directly from the database by name to get the absolute correct ID
        const catRecord = await db
          .select()
          .from(categories)
          .where(eq(categories.name, catName))
          .limit(1);

        if (catRecord.length === 0) {
          console.warn(`Category "${catName}" not found in database.`);
          continue;
        }
        const categoryId = catRecord[0].id;

        // A. Legacy Table
        const existingLegacy = await db
          .select()
          .from(categoriesByCompany)
          .where(
            and(
              eq(categoriesByCompany.company, companyName),
              eq(categoriesByCompany.category, catName)
            )
          )
          .limit(1);

        if (existingLegacy.length === 0) {
          await db
            .insert(categoriesByCompany)
            .values({ company: companyName, category: catName, active: true });
        }

        // B. Relational Table
        const existingRelational = await db
          .select()
          .from(companyCategories)
          .where(
            and(
              eq(companyCategories.companyId, companyId),
              eq(companyCategories.categoryId, categoryId)
            )
          )
          .limit(1);

        if (existingRelational.length === 0) {
          await db
            .insert(companyCategories)
            .values({ companyId, categoryId });
        }
      }
    }
    console.log('Company category associations mapped successfully.');

    // 5. Seed Admin Agents (and legacy ones)
    console.log('Seeding agent accounts...');
    const defaultAgents = [
      // Required Admin Users
      {
        name: 'Administrador',
        email: 'admin@localhost',
        pass: 'admin123',
        role: 'admin',
        group: 'Administradores',
        company: 'Tmax Tecnologia',
        lastSeen: 'Agora',
        color: '#3b82f6',
      },
      {
        name: 'Administrador',
        email: 'admin',
        pass: 'admin123',
        role: 'admin',
        group: 'Administradores',
        company: 'Tmax Tecnologia',
        lastSeen: 'Agora',
        color: '#3b82f6',
      },
      // Original Agents for Backwards Compatibility
      {
        name: 'Daniel Formigari',
        email: 'daniel.formigari@tmax.com.br',
        pass: '86463007',
        role: 'admin',
        group: 'TMAX',
        lastSeen: 'Agora',
        color: '#06b6d4',
        company: 'Tmax Tecnologia',
      },
      {
        name: 'Rodrigo Siqueira',
        email: 'rodrigo.siqueira@tmax.com.br',
        pass: 'romana2024',
        role: 'admin',
        group: 'TMAX',
        lastSeen: 'Agora',
        color: '#f97316',
        company: 'Tmax Tecnologia',
      },
      {
        name: 'Rodrigo Siqueira',
        email: 'rodsiqueira93@gmail.com',
        pass: 'romana2024',
        role: 'admin',
        group: 'TMAX',
        lastSeen: 'Agora',
        color: '#f97316',
        company: 'Tmax Tecnologia',
      },
      {
        name: 'Fabio Trevisiol',
        email: 'fabio.trevisiol@tmax.com.br',
        pass: 'onlyfans',
        role: 'admin',
        group: 'TMAX',
        lastSeen: 'Agora',
        color: '#10b981',
        company: 'Tmax Tecnologia',
      },
      {
        name: 'Roberta Alonso',
        email: 'roberta@mastersae.com.br',
        pass: '123',
        role: 'agent',
        group: 'MASTERSAE',
        lastSeen: 'Agora',
        color: '#8b5cf6',
        company: 'Filtros Brasil',
        companiesPermitted: 'Filtros Brasil',
      },
      {
        name: 'Liferson Young',
        email: 'liferson@mastersae.com.br',
        pass: '123',
        role: 'agent',
        group: 'MASTERSAE',
        lastSeen: 'Agora',
        color: '#ef4444',
        company: 'Filtros Brasil',
        companiesPermitted: 'Filtros Brasil',
      },
      {
        name: 'Andre Luis',
        email: 'andre.costa@tmax.com.br',
        pass: 'Biscoito*',
        role: 'admin',
        group: 'TMAX',
        lastSeen: 'Agora',
        color: '#8b5cf6',
        company: 'Tmax Tecnologia',
      },
    ];

    for (const a of defaultAgents) {
      const existing = await db
        .select()
        .from(agents)
        .where(eq(agents.email, a.email));

      if (existing.length === 0) {
        await db.insert(agents).values({
          name: a.name,
          email: a.email,
          pass: a.pass,
          passHash: bcrypt.hashSync(a.pass, 12),
          role: a.role,
          group: a.group,
          company: a.company,
          companiesPermitted: (a as any).companiesPermitted || null,
          lastSeen: a.lastSeen,
          color: a.color,
          active: true,
        });
        console.log(`Agent "${a.name}" (${a.email}) seeded.`);
      } else {
        await db
          .update(agents)
          .set({
            companiesPermitted: (a as any).companiesPermitted || existing[0].companiesPermitted,
          })
          .where(eq(agents.id, existing[0].id));
        console.log(`Agent "${a.name}" (${a.email}) already exists. Permitted companies updated.`);
      }
    }

    // 6. Seed Default Ticket Custom Fields
    console.log('Seeding custom ticket fields...');
    const defaultFields = [
      {
        fieldId: 'assunto',
        label: 'Assunto',
        labelClient: 'Título',
        type: 'text',
        default: true,
        visible: true,
        agentReq: true,
        agentClose: true,
        clientSee: true,
        clientEdit: true,
        clientReq: true,
      },
      {
        fieldId: 'tipo',
        label: 'Tipo',
        labelClient: 'Tipo',
        type: 'dropdown',
        default: true,
        visible: true,
        agentReq: false,
        agentClose: true,
        clientSee: true,
        clientEdit: true,
        clientReq: true,
        options: JSON.stringify(compCats['Filtros Brasil']),
      },
      { fieldId: 'status', label: 'Status', labelClient: 'Status', type: 'system', default: true, visible: true },
      { fieldId: 'prioridade', label: 'Prioridade', labelClient: 'Prioridade', type: 'system', default: true, visible: true },
      { fieldId: 'grupo', label: 'Grupo', labelClient: 'Grupo', type: 'system', default: true, visible: true },
      { fieldId: 'agente', label: 'Agente', labelClient: 'Agente', type: 'system', default: true, visible: true },
      {
        fieldId: 'descricao',
        label: 'Descrição',
        labelClient: 'Descrição',
        type: 'textarea',
        default: true,
        visible: true,
        agentReq: true,
        agentClose: false,
        clientSee: true,
        clientEdit: true,
        clientReq: true,
      },
    ];

    for (const f of defaultFields) {
      const existing = await db
        .select()
        .from(ticketFields)
        .where(eq(ticketFields.fieldId, f.fieldId));

      if (existing.length === 0) {
        await db.insert(ticketFields).values({
          fieldId: f.fieldId,
          label: f.label,
          labelClient: f.labelClient,
          type: f.type,
          default: f.default,
          visible: f.visible,
          agentReq: f.agentReq,
          agentClose: f.agentClose,
          clientSee: f.clientSee,
          clientEdit: f.clientEdit,
          clientReq: f.clientReq,
          options: f.options || null,
          active: true,
        });
        console.log(`Ticket field "${f.fieldId}" seeded.`);
      } else {
        console.log(`Ticket field "${f.fieldId}" already exists.`);
      }
    }

    // 7. Seed Brand settings
    console.log('Seeding brand configuration...');
    const existingBrand = await db.select().from(brand);
    if (existingBrand.length === 0) {
      await db.insert(brand).values({
        name: 'Tmax Ticket - Portal',
        initials: 'T',
        color: '#f97316',
        phone: '(11) 4034-2059',
        image: 'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjUgNSBMNDggMjAuMyBMNDggNTEuNSBMMjUgMzYuMiBaIiBmaWxsPSIjZjk3MzE2Ii8+PHBhdGggZD0iTTI1IDQ4LjUgTDQ4IDYzLjggTDQ4IDk1IEwyNSA3OS43IFoiIGZpbGw9IiNmOTczMTYiLz48cGF0aCBkPSJNNTIgMjYgTDgwIDUwIEw1MiA3NCBaIiBmaWxsPSIjZjk3MzE2Ii8+PC9zdmc+',
        portalName: 'HelpDesk - Tmax Tecnologia',
        portalInitials: 'T',
        portalColor: '#f97316',
        portalImage: 'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjUgNSBMNDggMjAuMyBMNDggNTEuNSBMMjUgMzYuMiBaIiBmaWxsPSIjZjk3MzE2Ii8+PHBhdGggZD0iTTI1IDQ4LjUgTDQ4IDYzLjggTDQ4IDk1IEwyNSA3OS43IFoiIGZpbGw9IiNmOTczMTYiLz48cGF0aCBkPSJNNTIgMjYgTDgwIDUwIEw1MiA3NCBaIiBmaWxsPSIjZjk3MzE2Ii8+PC9zdmc+',
        loginName: 'HelpDesk - Tmax Tecnologia',
        active: true,
      });
      console.log('Brand configuration seeded.');
    } else {
      console.log('Brand configuration already exists.');
    }

    // 8. Seed Notification settings
    console.log('Seeding notification settings...');
    const existingNotif = await db.select().from(notifSettings);
    if (existingNotif.length === 0) {
      await db.insert(notifSettings).values({
        evtCreated: true,
        evtReply: true,
        evtClosed: true,
        adminEmail: 'ticket.consultoria@tmax.com.br',
        tplCreatedSubject: 'Chamado #{ticket} recebido com sucesso!',
        tplCreatedBody:
          'Olá {nome},\n\nSeu chamado #{ticket} foi registrado em nosso sistema.\n\n📅 Data de abertura: {data} às {hora}\n\n📝 Assunto: {assunto}\n\nEm breve nossa equipe entrará em contato.\n\nAtenciosamente,\n\nSuporte Técnico',
        tplReplySubject: 'Nova resposta no chamado #{ticket}',
        tplReplyBody:
          'Olá {nome},\n\nVocê recebeu uma nova resposta no seu chamado #{ticket}.\n\n💬 Resposta do suporte:\n\n{resposta}\n\nPara visualizar ou responder, acesse o portal.\n\nAtenciosamente,\n\nSuporte Técnico',
        tplResolvedSubject: 'Chamado #{ticket} resolvido!',
        tplResolvedBody:
          'Olá {nome},\n\nSeu chamado #{ticket} foi resolvido com sucesso! ✅\n\nFicamos à disposição para qualquer dúvida.\n\nPrecisando, é só nos chamar!\n\nAtenciosamente,\n\nSuporte Técnico',
        active: true,
      });
      console.log('Notification settings seeded.');
    } else {
      console.log('Notification settings already exists.');
    }

    // 9. Seed Default Contacts for system usage
    console.log('Seeding contact list...');
    const defaultContacts = [
      {
        name: 'Adriana Botelho',
        title: 'Coordenador Financeiro',
        company: 'Filtros Brasil',
        email: 'adriana.botelho@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#f97316',
      },
      {
        name: 'Alessandro Barbosa',
        title: 'Vendas',
        company: 'Filtros Brasil',
        email: 'alessandro.barbosa@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#ec4899',
      },
      {
        name: 'Almoxarifado Filtros Brasil',
        title: 'Almoxarifado',
        company: 'Filtros Brasil',
        email: 'almoxarifado@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#f97316',
      },
      {
        name: 'Ana Santos',
        title: 'Financeiro',
        company: 'Filtros Brasil',
        email: 'ana.santos@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#ec4899',
      },
      {
        name: 'Andre Silva',
        title: 'Financeiro',
        company: 'Filtros Brasil',
        email: 'andre.silva@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#f59e0b',
      },
      {
        name: 'Andrea Santos',
        title: '',
        company: 'Filtros Brasil',
        email: 'andrea.santos@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#8b5cf6',
      },
      {
        name: 'Arthur Amorim',
        title: 'Suprimentos',
        company: 'Filtros Brasil',
        email: 'arthur.amorim@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#06b6d4',
      },
      {
        name: 'Beatriz Moreira',
        title: '',
        company: 'Filtros Brasil',
        email: 'beatriz.oliveira@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#10b981',
      },
      {
        name: 'Brenda Censi',
        title: 'Compras',
        company: 'Filtros Brasil',
        email: 'brenda.censi@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#84cc16',
      },
      {
        name: 'Bruno Rocha',
        title: 'Marketing',
        company: 'Filtros Brasil',
        email: 'bruno.rocha@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#f59e0b',
      },
      {
        name: 'Cristiane Porto',
        title: 'RH',
        company: 'Filtros Brasil',
        email: 'cristiane.porto@filtrosbrasil.com.br',
        phone: '',
        pass: 'Fb@102030',
        color: '#3b82f6',
      },
    ];

    for (const c of defaultContacts) {
      const existing = await db
        .select()
        .from(contacts)
        .where(eq(contacts.email, c.email));

      if (existing.length === 0) {
        await db.insert(contacts).values({
          name: c.name,
          title: c.title,
          company: c.company,
          email: c.email,
          phone: c.phone,
          pass: c.pass,
          passHash: bcrypt.hashSync(c.pass, 12),
          color: c.color,
          active: true,
        });
        console.log(`Contact "${c.name}" seeded.`);
      } else {
        console.log(`Contact "${c.name}" already exists.`);
      }
    }

    // 10. Seed Default SLAs
    console.log('Seeding default SLAs...');
    
    const defaultSlasToSeed = [
      // Global Defaults (companyId: null)
      { companyName: null, prio: 'baixa', firstResponseTime: 480, resolutionTime: 2880 }, // 8h / 48h
      { companyName: null, prio: 'media', firstResponseTime: 240, resolutionTime: 1440 }, // 4h / 24h
      { companyName: null, prio: 'alta', firstResponseTime: 120, resolutionTime: 480 },   // 2h / 8h
      { companyName: null, prio: 'urgente', firstResponseTime: 30, resolutionTime: 120 },  // 30m / 2h

      // Filtros Brasil (custom stricter SLA)
      { companyName: 'Filtros Brasil', prio: 'baixa', firstResponseTime: 240, resolutionTime: 1440 },
      { companyName: 'Filtros Brasil', prio: 'media', firstResponseTime: 120, resolutionTime: 720 },
      { companyName: 'Filtros Brasil', prio: 'alta', firstResponseTime: 60, resolutionTime: 240 },
      { companyName: 'Filtros Brasil', prio: 'urgente', firstResponseTime: 15, resolutionTime: 60 },
    ];

    for (const s of defaultSlasToSeed) {
      let companyId: string | null = null;
      if (s.companyName) {
        const found = await db
          .select()
          .from(companies)
          .where(eq(companies.name, s.companyName))
          .limit(1);
          
        if (found.length > 0) {
          companyId = found[0].id;
        } else {
          continue; // skip if company not seeded
        }
      }

      // Check if SLA for this company & priority already exists
      let existingSla;
      if (companyId) {
        existingSla = await db
          .select()
          .from(slas)
          .where(and(eq(slas.companyId, companyId), eq(slas.prio, s.prio)))
          .limit(1);
      } else {
        existingSla = await db
          .select()
          .from(slas)
          .where(and(isNull(slas.companyId), eq(slas.prio, s.prio)))
          .limit(1);
      }

      if (existingSla.length === 0) {
        await db.insert(slas).values({
          companyId,
          prio: s.prio,
          firstResponseTime: s.firstResponseTime,
          resolutionTime: s.resolutionTime,
          active: true,
        });
        console.log(`SLA for ${s.companyName || 'GLOBAL'} (${s.prio}) seeded.`);
      } else {
        console.log(`SLA for ${s.companyName || 'GLOBAL'} (${s.prio}) already exists.`);
      }
    }

    console.log('Seeding process completed successfully!');
  } catch (error) {
    console.error('Seed execution failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seed();
