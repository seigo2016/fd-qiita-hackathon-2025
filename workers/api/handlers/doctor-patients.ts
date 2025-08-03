import { Hono, type Context } from 'hono';
import { drizzle } from 'drizzle-orm/d1';
import { DrizzleRepositoryFactory } from '../../repositories';
import { authMiddleware } from '../../auth/middleware';

const doctorPatientHandlers = new Hono();

doctorPatientHandlers.get('/', authMiddleware(), async (c: Context) => {
    const user = c.get('user');
    
    // ユーザーが存在し、IDが存在することを確認
    if (!user || !user.id) {
        return c.json({ error: 'User not authenticated or user ID missing' }, 401);
    }
    
    const db = drizzle(c.env.DB);
    const repoFactory = new DrizzleRepositoryFactory(db);
    const patientRepo = repoFactory.createPatientRepository();

    const patients = await patientRepo.getPatientsByDoctorId(user.id);

    return c.json({ patients });
});

doctorPatientHandlers.get('/:id', authMiddleware(), async (c: Context) => {
    const user = c.get('user');
    
    // ユーザーが存在し、IDが存在することを確認
    if (!user || !user.id) {
        return c.json({ error: 'User not authenticated or user ID missing' }, 401);
    }
    
    const patientId = parseInt(c.req.param('id'), 10);
    const db = drizzle(c.env.DB);
    const repoFactory = new DrizzleRepositoryFactory(db);
    const patientRepo = repoFactory.createPatientRepository();

    const patient = await patientRepo.getPatientByIdAndDoctorId(patientId, user.id);

    if (!patient) {
        return c.json({ error: 'Patient not found or not assigned to this doctor' }, 404);
    }

    return c.json({ patient });
});

// 患者の医療記録一覧を取得
doctorPatientHandlers.get('/:id/medical-records', authMiddleware(), async (c: Context) => {
    const user = c.get('user');
    
    // ユーザーが存在し、IDが存在することを確認
    if (!user || !user.id) {
        return c.json({ error: 'User not authenticated or user ID missing' }, 401);
    }
    
    const patientId = parseInt(c.req.param('id'), 10);
    const db = drizzle(c.env.DB);
    const repoFactory = new DrizzleRepositoryFactory(db);
    const patientRepo = repoFactory.createPatientRepository();
    const medicalRecordRepo = repoFactory.createMedicalRecordRepository();

    // まず患者がこの医師に紐づいているかを確認
    const patient = await patientRepo.getPatientByIdAndDoctorId(patientId, user.id);
    
    if (!patient) {
        return c.json({ error: 'Patient not found or not assigned to this doctor' }, 404);
    }

    // 患者の医療記録を取得（リポジトリ経由で適切に）
    const records = await medicalRecordRepo.findByPatientId(patientId);

    // フロントエンドが期待する形式に変換
    const formattedRecords = records.map(record => ({
        id: record.id,
        appointmentId: record.appointmentId,
        date: record.createdAt, // 作成日時を使用
        symptoms: record.subjective,
        diagnosis: record.assessment,
        treatment: record.plan,
        notes: record.objective,
    }));

    return c.json({ records: formattedRecords });
});

export default doctorPatientHandlers;