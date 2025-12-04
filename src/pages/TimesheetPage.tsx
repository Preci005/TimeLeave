import React, { useRef, useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { collection, addDoc, serverTimestamp, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import SignatureCanvas, { SignatureCanvasRef } from '@/components/SignatureCanvas';
import StatusBadge from '@/components/StatusBadge';
import { Clock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { format, startOfWeek, endOfWeek, addDays } from 'date-fns';

interface DayEntry {
  date: string;
  hours: number;
}

interface Timesheet {
  id: string;
  weekEnding: string;
  totalHours: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
}

const TimesheetPage: React.FC = () => {
  const { user, profile } = useAuth();
  const signatureRef = useRef<SignatureCanvasRef>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [signature, setSignature] = useState('');
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);
  
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
  
  const [entries, setEntries] = useState<DayEntry[]>(
    Array.from({ length: 7 }, (_, i) => ({
      date: format(addDays(weekStart, i), 'yyyy-MM-dd'),
      hours: 0,
    }))
  );

  useEffect(() => {
    if (!user) return;

    const fetchTimesheets = async () => {
      try {
        const timesheetsQuery = query(
          collection(db, 'timesheets'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(timesheetsQuery);
        const data = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Timesheet[];
        setTimesheets(data);
      } catch (error) {
        console.error('Error fetching timesheets:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTimesheets();
  }, [user]);

  const totalHours = entries.reduce((sum, entry) => sum + entry.hours, 0);

  const handleHoursChange = (index: number, value: string) => {
    const hours = parseFloat(value) || 0;
    setEntries(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], hours: Math.min(Math.max(0, hours), 24) };
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error('You must be logged in');
      return;
    }

    if (signatureRef.current?.isEmpty()) {
      toast.error('Please provide your signature');
      return;
    }

    if (totalHours === 0) {
      toast.error('Please enter at least some hours');
      return;
    }

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'timesheets'), {
        userId: user.uid,
        userName: profile?.name,
        userEmail: profile?.email,
        weekEnding: format(weekEnd, 'yyyy-MM-dd'),
        entries,
        totalHours,
        signature: signatureRef.current?.toDataURL(),
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      toast.success('Timesheet submitted successfully!');
      
      // Reset form
      setEntries(Array.from({ length: 7 }, (_, i) => ({
        date: format(addDays(weekStart, i), 'yyyy-MM-dd'),
        hours: 0,
      })));
      signatureRef.current?.clear();
      
      // Refresh timesheets
      const timesheetsQuery = query(
        collection(db, 'timesheets'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(timesheetsQuery);
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Timesheet[];
      setTimesheets(data);
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit timesheet');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Timesheet</h1>
        <p className="text-muted-foreground mt-1">
          Submit your weekly hours with digital signature
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Timesheet Form */}
        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle>Weekly Timesheet</CardTitle>
                <CardDescription>
                  Week of {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d, yyyy')}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-3">
                {entries.map((entry, index) => (
                  <div key={entry.date} className="flex items-center gap-4">
                    <div className="w-28 text-sm font-medium">
                      {format(new Date(entry.date), 'EEE, MMM d')}
                    </div>
                    <Input
                      type="number"
                      min="0"
                      max="24"
                      step="0.5"
                      value={entry.hours || ''}
                      onChange={(e) => handleHoursChange(index, e.target.value)}
                      placeholder="0"
                      className="w-24"
                    />
                    <span className="text-sm text-muted-foreground">hours</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-lg bg-muted p-4">
                <span className="font-medium">Total Hours</span>
                <span className="text-2xl font-bold text-primary">{totalHours}</span>
              </div>

              <div className="space-y-2">
                <Label>Digital Signature</Label>
                <SignatureCanvas
                  ref={signatureRef}
                  onChange={setSignature}
                />
              </div>

              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Timesheet
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Previous Timesheets */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Previous Submissions</CardTitle>
            <CardDescription>Your submitted timesheets</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : timesheets.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No timesheets submitted yet
              </p>
            ) : (
              <div className="space-y-3">
                {timesheets.map((timesheet) => (
                  <div
                    key={timesheet.id}
                    className="flex items-center justify-between rounded-lg border p-4"
                  >
                    <div>
                      <p className="font-medium">
                        Week ending {format(new Date(timesheet.weekEnding), 'MMM d, yyyy')}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {timesheet.totalHours} hours
                      </p>
                    </div>
                    <StatusBadge status={timesheet.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TimesheetPage;
