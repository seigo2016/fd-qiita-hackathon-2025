import { useEffect, useState } from 'react'
import { type LoaderFunctionArgs } from 'react-router'
import { Link, useParams } from 'react-router'
import { Loading } from '~/components/common/Loading'
import { useAuth } from '~/contexts/AuthContext'
import { getAuthToken } from '~/utils/auth'

interface Patient {
  id: number
  name: string
  email: string
  phoneNumber: string | null
  dateOfBirth: string | null
  gender: 'male' | 'female' | 'other' | null
  medicalHistory?: string | null
  allergies?: string | null
  currentMedications?: string | null
}

interface MedicalHistory {
  allergies: string[]
  medications: string[]
  conditions: string[]
}

interface MedicalRecord {
  id: number
  date: string
  symptoms: string
  diagnosis: string
  treatment: string
  notes?: string
}

export async function loader({ request: _request }: LoaderFunctionArgs) {
  return {
    needsClientLoad: true
  }
}

export default function DoctorPatientDetail() {
  const { id } = useParams()
  const [patient, setPatient] = useState<Patient | null>(null)
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([])
  const [token, setToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const { isLoading } = useAuth()
  
  useEffect(() => {
    // クライアントサイドでのみトークンを取得
    const authToken = getAuthToken()
    setToken(authToken)
  }, [])

  useEffect(() => {
    if (!token || !id) {
      return
    }

    const fetchPatientData = async () => {
      try {
        setLoading(true)
        
        // 患者情報を取得
        const patientResponse = await fetch(`/api/worker/doctor/patients/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          },
        })
        
        if (!patientResponse.ok) {
          throw new Error('Failed to fetch patient')
        }
        
        const patientData: { patient: Patient } = await patientResponse.json()
        setPatient(patientData.patient)

        // 診療記録を取得
        const recordsResponse = await fetch(`/api/worker/doctor/patients/${id}/medical-records`, {
          headers: {
            'Authorization': `Bearer ${token}`
          },
        })
        
        if (recordsResponse.ok) {
          const recordsData: { records: MedicalRecord[] } = await recordsResponse.json()
          setMedicalRecords(recordsData.records || [])
        }
        
      } catch (error) {
        console.error('Error fetching patient data:', error)
        setError('患者データの取得に失敗しました')
      } finally {
        setLoading(false)
      }
    }

    fetchPatientData()
  }, [token, id])

  // 認証状態を確認中の場合はローディング表示
  if (isLoading || loading) {
    return <Loading fullScreen message="データを読み込み中..." />
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <p className="text-red-800">{error}</p>
        </div>
        <div className="mt-4">
          <Link
            to="/worker/doctor/patients"
            className="text-indigo-600 hover:text-indigo-900"
          >
            ← 患者一覧に戻る
          </Link>
        </div>
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <p className="text-yellow-800">患者が見つかりません</p>
        </div>
        <div className="mt-4">
          <Link
            to="/worker/doctor/patients"
            className="text-indigo-600 hover:text-indigo-900"
          >
            ← 患者一覧に戻る
          </Link>
        </div>
      </div>
    )
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) {
      return '未設定'
    }
    return new Date(dateString).toLocaleDateString('ja-JP')
  }

  const getGenderLabel = (gender: string | null) => {
    switch (gender) {
      case 'male': return '男性'
      case 'female': return '女性'
      case 'other': return 'その他'
      default: return '未設定'
    }
  }

  const parseMedicalHistory = (medicalHistoryJson: string | null | undefined): MedicalHistory => {
    if (!medicalHistoryJson) {
      return { allergies: [], medications: [], conditions: [] }
    }
    
    try {
      const parsed = JSON.parse(medicalHistoryJson)
      return {
        allergies: parsed.allergies || [],
        medications: parsed.medications || [],
        conditions: parsed.conditions || []
      }
    } catch (error) {
      console.error('Failed to parse medical history:', error)
      return { allergies: [], medications: [], conditions: [] }
    }
  }

  const formatArray = (items: string[]): string => {
    if (!items || items.length === 0) {
      return 'なし'
    }
    return items.join('、')
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <Link
          to="/worker/doctor/patients"
          className="text-indigo-600 hover:text-indigo-900"
        >
          ← 患者一覧に戻る
        </Link>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">{patient.name}さんの情報</h1>
        </div>
        
        <div className="px-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-lg font-medium text-gray-900 mb-4">基本情報</h2>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500">患者名</dt>
                  <dd className="text-sm text-gray-900">{patient.name}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">メールアドレス</dt>
                  <dd className="text-sm text-gray-900">{patient.email}</dd>
                </div>
                {patient.phoneNumber && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">電話番号</dt>
                    <dd className="text-sm text-gray-900">{patient.phoneNumber}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-sm font-medium text-gray-500">生年月日</dt>
                  <dd className="text-sm text-gray-900">{formatDate(patient.dateOfBirth)}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">性別</dt>
                  <dd className="text-sm text-gray-900">{getGenderLabel(patient.gender)}</dd>
                </div>
              </dl>
            </div>
            
            <div>
              <h2 className="text-lg font-medium text-gray-900 mb-4">医療情報</h2>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500">既往歴・疾患</dt>
                  <dd className="text-sm text-gray-900">
                    {formatArray(parseMedicalHistory(patient.medicalHistory).conditions)}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">アレルギー</dt>
                  <dd className="text-sm text-gray-900">
                    {formatArray(parseMedicalHistory(patient.medicalHistory).allergies)}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">現在の服薬</dt>
                  <dd className="text-sm text-gray-900">
                    {formatArray(parseMedicalHistory(patient.medicalHistory).medications)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">診療記録</h2>
        </div>
        
        <div className="px-6 py-4">
          {medicalRecords.length === 0 ? (
            <p className="text-gray-500">診療記録がありません。</p>
          ) : (
            <div className="space-y-4">
              {medicalRecords.map((record) => (
                <div key={record.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-md font-medium text-gray-900">
                      {formatDate(record.date)}
                    </h3>
                    <Link
                      to={`/worker/doctor/medical-records/${record.id}/edit`}
                      className="text-indigo-600 hover:text-indigo-900 text-sm"
                    >
                      編集
                    </Link>
                  </div>
                  <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">症状</dt>
                      <dd className="text-sm text-gray-900">{record.symptoms}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">診断</dt>
                      <dd className="text-sm text-gray-900">{record.diagnosis}</dd>
                    </div>
                    <div className="md:col-span-2">
                      <dt className="text-sm font-medium text-gray-500">治療・処方</dt>
                      <dd className="text-sm text-gray-900">{record.treatment}</dd>
                    </div>
                    {record.notes && (
                      <div className="md:col-span-2">
                        <dt className="text-sm font-medium text-gray-500">備考</dt>
                        <dd className="text-sm text-gray-900">{record.notes}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
