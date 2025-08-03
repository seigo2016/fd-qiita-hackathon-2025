import { eq, desc } from 'drizzle-orm'
import type { DrizzleD1Database } from 'drizzle-orm/d1'
import type { LibSQLDatabase } from 'drizzle-orm/libsql'
import { medicalRecords, appointments } from '../../db/schema'
import type { MedicalRecord, NewMedicalRecord } from '../../db/types'
import { type MedicalRecordRepository } from '../interfaces'

type Database = DrizzleD1Database | LibSQLDatabase

export class DrizzleMedicalRecordRepository implements MedicalRecordRepository {
  constructor(private db: Database) {}

  async findById(id: number): Promise<MedicalRecord | null> {
    const result = await this.db
      .select()
      .from(medicalRecords)
      .where(eq(medicalRecords.id, id))
      .limit(1)
      .all()

    return result[0] ?? null
  }

  async findAll(): Promise<MedicalRecord[]> {
    return await this.db.select().from(medicalRecords).all()
  }

  async create(data: Partial<NewMedicalRecord>): Promise<MedicalRecord> {
    const result = await this.db
      .insert(medicalRecords)
      .values(data as NewMedicalRecord)
      .returning()
      .all()

    return result[0]
  }

  async update(id: number, data: Partial<MedicalRecord>): Promise<MedicalRecord | null> {
    const result = await this.db
      .update(medicalRecords)
      .set(data)
      .where(eq(medicalRecords.id, id))
      .returning()
      .all()

    return result[0] ?? null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db
      .delete(medicalRecords)
      .where(eq(medicalRecords.id, id))
      .returning()
      .all()

    return result.length > 0
  }

  async findByAppointmentId(appointmentId: number): Promise<MedicalRecord | null> {
    const result = await this.db
      .select()
      .from(medicalRecords)
      .where(eq(medicalRecords.appointmentId, appointmentId))
      .limit(1)
      .all()

    return result[0] ?? null
  }

  async findByPatientId(patientId: number): Promise<MedicalRecord[]> {
    // まず、その患者の予約IDを全て取得
    const patientAppointments = await this.db
      .select()
      .from(appointments)
      .where(eq(appointments.patientId, patientId))
      .orderBy(desc(appointments.scheduledAt))
      .all()

    if (patientAppointments.length === 0) {
      return []
    }

    // 各予約の医療記録を取得
    const records: MedicalRecord[] = []
    for (const appointment of patientAppointments) {
      const record = await this.findByAppointmentId(appointment.id)
      if (record) {
        records.push(record)
      }
    }

    return records
  }
}
