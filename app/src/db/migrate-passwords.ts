import * as dotenv from 'dotenv';
dotenv.config();

import { db, pool } from './index.ts';
import { contacts, agents } from './schema.ts';
import bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';

async function runPasswordMigration() {
  console.log('Iniciando migração de senhas para hash (Correção 2)...');

  try {
    // 1. Migrate Contacts/Clients
    console.log('Buscando contatos...');
    const contactsList = await db.select().from(contacts);
    let migratedContacts = 0;

    for (const contact of contactsList) {
      if (!contact.passHash && contact.pass) {
        console.log(`Hashing senha para contato: ${contact.email}`);
        const hash = await bcrypt.hash(contact.pass, 12);
        await db
          .update(contacts)
          .set({ passHash: hash })
          .where(eq(contacts.id, contact.id));
        migratedContacts++;
      }
    }
    console.log(`Contatos migrados: ${migratedContacts} de ${contactsList.length}`);

    // 2. Migrate Agents/Admins
    console.log('Buscando agentes...');
    const agentsList = await db.select().from(agents);
    let migratedAgents = 0;

    for (const agent of agentsList) {
      if (!agent.passHash && agent.pass) {
        console.log(`Hashing senha para agente: ${agent.email}`);
        const hash = await bcrypt.hash(agent.pass, 12);
        await db
          .update(agents)
          .set({ passHash: hash })
          .where(eq(agents.id, agent.id));
        migratedAgents++;
      }
    }
    console.log(`Agentes migrados: ${migratedAgents} de ${agentsList.length}`);

    console.log('Migração de senhas concluída com sucesso!');
  } catch (error) {
    console.error('Falha na migração de senhas:', error);
  } finally {
    await pool.end();
  }
}

runPasswordMigration();
