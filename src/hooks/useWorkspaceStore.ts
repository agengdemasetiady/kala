import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { createEmptyWorkspaceState, createSeedState } from '../data/seed';
import {
  daysDiff,
  formatRp,
  formatShortDateId,
  formatTimeStampNow,
  getMemberPaidAmount,
  getTodayIso
} from '../lib/format';
import { playSubtleChime } from '../lib/sound';
import type {
  ClassSession,
  Course,
  NoteBlockType,
  NotePage,
  NotifPrefs,
  PatunganItem,
  TaskItem,
  TaskStatus,
  UserProfile,
  WorkspaceState
} from '../types';

const STORAGE_KEY = 'kala_auth_workspace_v3';

function loadInitialState(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceState;
      if (
        parsed &&
        parsed.profile?.isLoggedIn &&
        Array.isArray(parsed.tasks) &&
        Array.isArray(parsed.notes) &&
        Array.isArray(parsed.patungan) &&
        Array.isArray(parsed.courses) &&
        Array.isArray(parsed.schedule)
      ) {
        return parsed;
      }
    }
  } catch {
    // fallback to fresh demo seed in memory
  }
  const seed = createSeedState();
  return {
    ...seed,
    profile: {
      ...seed.profile,
      isLoggedIn: false
    }
  };
}

export function useWorkspaceStore() {
  const [state, setState] = useState<WorkspaceState>(loadInitialState);
  const todayIso = getTodayIso();

  // Only persist locally when the user is logged into their account.
  // Demo / Guest mode runs strictly in memory so refreshing resets cleanly without leaving permanent guest state.
  useEffect(() => {
    try {
      if (state.profile.isLoggedIn) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const getCourse = useCallback(
    (courseId?: string): Course => {
      return state.courses.find((c) => c.id === courseId) || state.courses[0] || {
        id: 'umum',
        name: 'Umum',
        short: 'Umum',
        color: '#146C5E',
        sks: 2
      };
    },
    [state.courses]
  );

  // Strict metrics reconciliation
  const metrics = useMemo(() => {
    const pendingTasks = state.tasks.filter((t) => t.status !== 'done');
    const doneTasks = state.tasks.filter((t) => t.status === 'done');
    const overdueTasks = pendingTasks.filter((t) => daysDiff(todayIso, t.dueDate) < 0);
    const urgentSoon = pendingTasks.filter((t) => daysDiff(todayIso, t.dueDate) <= 2);

    let unpaidTotal = 0;
    let unpaidPeople = 0;
    let grandPatunganTotal = 0;
    let collectedTotal = 0;

    state.patungan.forEach((p) => {
      p.members.forEach((m) => {
        const paidAmt = getMemberPaidAmount(m);
        const rem = Math.max(0, m.share - paidAmt);
        grandPatunganTotal += m.share;
        collectedTotal += paidAmt;
        if (rem > 0) {
          unpaidTotal += rem;
          unpaidPeople += 1;
        }
      });
    });

    const totalSks = state.courses.reduce((sum, c) => sum + (c.sks || 0), 0);

    return {
      pendingTasks,
      doneTasks,
      overdueTasks,
      urgentSoon,
      unpaidTotal,
      unpaidPeople,
      grandPatunganTotal,
      collectedTotal,
      totalSks
    };
  }, [state.tasks, state.patungan, state.courses, todayIso]);

  // TASKS CRUD
  const addTask = useCallback((taskInput: Omit<TaskItem, 'id'>) => {
    const newTask: TaskItem = {
      ...taskInput,
      id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    };
    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks]
    }));
    toast.success('Tugas ditambahkan', {
      description: newTask.title
    });
    return newTask.id;
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<TaskItem>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t))
    }));
  }, []);

  const toggleTaskDone = useCallback(
    (id: string) => {
      const target = state.tasks.find((t) => t.id === id);
      if (!target) return;
      const prevStatus: TaskStatus = target.status;
      const nextStatus: TaskStatus = prevStatus === 'done' ? 'todo' : 'done';

      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status: nextStatus } : t))
      }));

      if (nextStatus === 'done') {
        if (state.notifPrefs.sound) playSubtleChime('done');
        toast.success('Tugas diserahkan', {
          description: target.title,
          action: {
            label: 'Urungkan',
            onClick: () => {
              setState((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status: prevStatus } : t))
              }));
            }
          }
        });
      } else {
        toast('Tugas dibuka kembali', { description: target.title });
      }
    },
    [state.tasks, state.notifPrefs.sound]
  );

  const moveTaskStatus = useCallback((id: string, nextStatus: TaskStatus) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target || target.status === nextStatus) return prev;
      if (nextStatus === 'done' && prev.notifPrefs.sound) {
        playSubtleChime('done');
      }
      return {
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status: nextStatus } : t))
      };
    });
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      const removed = state.tasks.find((t) => t.id === id);
      if (!removed) return;
      const index = state.tasks.findIndex((t) => t.id === id);
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id)
      }));
      toast('Tugas dihapus', {
        description: removed.title,
        action: {
          label: 'Urungkan',
          onClick: () => {
            setState((prev) => {
              const copy = [...prev.tasks];
              copy.splice(Math.min(index, copy.length), 0, removed);
              return { ...prev, tasks: copy };
            });
          }
        }
      });
    },
    [state.tasks]
  );

  const toggleTaskPin = useCallback(
    (id: string) => {
      const target = state.tasks.find((t) => t.id === id);
      if (!target) return;
      const nextPinned = !target.pinned;
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, pinned: nextPinned } : t))
      }));
      toast(nextPinned ? 'Tugas disematkan di sidebar' : 'Sematan tugas dilepas', {
        description: target.title
      });
    },
    [state.tasks]
  );

  const toggleNotePin = useCallback(
    (noteId: string) => {
      const target = state.notes.find((n) => n.id === noteId);
      if (!target) return;
      const nextPinned = !target.pinned;
      setState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === noteId ? { ...n, pinned: nextPinned } : n))
      }));
      toast(nextPinned ? 'Catatan disematkan di sidebar' : 'Sematan catatan dilepas', {
        description: target.title
      });
    },
    [state.notes]
  );

  // NOTES CRUD
  const createNote = useCallback(
    (courseId?: string): string => {
      const defaultCourse = courseId || state.courses[0]?.id || 'algo';
      const id = `n_${Date.now()}`;
      const newPage: NotePage = {
        id,
        title: 'Catatan Kuliah Baru',
        courseId: defaultCourse,
        pinned: false,
        updatedAt: 'Baru saja dibuat',
        blocks: [
          { id: `b_${Date.now()}_1`, type: 'text', text: '' },
          { id: `b_${Date.now()}_2`, type: 'todo', text: 'Tulis poin penting kuliah', done: false }
        ]
      };
      setState((prev) => ({
        ...prev,
        notes: [newPage, ...prev.notes]
      }));
      return id;
    },
    [state.courses]
  );

  const updateNoteMeta = useCallback((noteId: string, patch: Partial<Omit<NotePage, 'blocks'>>) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId
          ? {
              ...n,
              ...patch,
              updatedAt: patch.updatedAt ?? formatTimeStampNow()
            }
          : n
      )
    }));
  }, []);

  const updateNoteBlocks = useCallback((noteId: string, updater: (blocks: NotePage['blocks']) => NotePage['blocks']) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId
          ? {
              ...n,
              blocks: updater(n.blocks),
              updatedAt: formatTimeStampNow()
            }
          : n
      )
    }));
  }, []);

  const addNoteBlock = useCallback((noteId: string, type: NoteBlockType, afterBlockId?: string): string => {
    const newBlockId = `b_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => {
        if (n.id !== noteId) return n;
        const newBlock = {
          id: newBlockId,
          type,
          text: '',
          done: type === 'todo' ? false : undefined
        };
        if (!afterBlockId) {
          return { ...n, blocks: [...n.blocks, newBlock], updatedAt: formatTimeStampNow() };
        }
        const idx = n.blocks.findIndex((b) => b.id === afterBlockId);
        const copy = [...n.blocks];
        copy.splice(idx >= 0 ? idx + 1 : copy.length, 0, newBlock);
        return { ...n, blocks: copy, updatedAt: formatTimeStampNow() };
      })
    }));
    return newBlockId;
  }, []);

  const deleteNote = useCallback(
    (noteId: string) => {
      const removed = state.notes.find((n) => n.id === noteId);
      if (!removed) return false;
      setState((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId)
      }));
      toast('Halaman catatan dihapus', {
        id: `del-note-${noteId}`,
        description: removed.title,
        action: {
          label: 'Urungkan',
          onClick: () => {
            setState((prev) => ({ ...prev, notes: [removed, ...prev.notes] }));
          }
        }
      });
      return true;
    },
    [state.notes]
  );

  // SCHEDULE CRUD
  const addClassSession = useCallback((session: Omit<ClassSession, 'id'>) => {
    const created: ClassSession = { ...session, id: `s_${Date.now()}` };
    setState((prev) => ({
      ...prev,
      schedule: [...prev.schedule, created].sort(
        (a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime)
      )
    }));
    toast.success('Jadwal kelas ditambahkan');
  }, []);

  const deleteClassSession = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      schedule: prev.schedule.filter((s) => s.id !== id)
    }));
    toast('Jadwal kelas dihapus');
  }, []);

  // PATUNGAN CRUD
  const addPatungan = useCallback(
    (payload: Omit<PatunganItem, 'id' | 'createdAt'>) => {
      const created: PatunganItem = {
        ...payload,
        id: `p_${Date.now()}`,
        createdAt: formatShortDateId(todayIso)
      };
      setState((prev) => ({
        ...prev,
        patungan: [created, ...prev.patungan]
      }));
      toast.success('Patungan dibuat', { description: created.title });
    },
    [todayIso]
  );

  const updatePatungan = useCallback(
    (patunganId: string, patch: Partial<Omit<PatunganItem, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        patungan: prev.patungan.map((p) => (p.id === patunganId ? { ...p, ...patch } : p))
      }));
      toast.success('Data patungan diperbarui');
    },
    []
  );

  const toggleMemberPaid = useCallback((patunganId: string, memberId: string) => {
    setState((prev) => ({
      ...prev,
      patungan: prev.patungan.map((p) => {
        if (p.id !== patunganId) return p;
        return {
          ...p,
          members: p.members.map((m) => {
            if (m.id !== memberId) return m;
            const currentPaid = getMemberPaidAmount(m);
            const nextPaid = currentPaid < m.share;
            return {
              ...m,
              paid: nextPaid,
              paidAmount: nextPaid ? m.share : 0,
              paidAt: nextPaid ? formatTimeStampNow().replace('Disimpan ', '') : undefined
            };
          })
        };
      })
    }));
  }, []);

  const updateMemberPayment = useCallback(
    (patunganId: string, memberId: string, nextPaidRaw: number, nextShareRaw?: number) => {
      let memberName = '';
      let finalPaid = 0;
      let finalShare = 0;

      setState((prev) => ({
        ...prev,
        patungan: prev.patungan.map((p) => {
          if (p.id !== patunganId) return p;
          return {
            ...p,
            members: p.members.map((m) => {
              if (m.id !== memberId) return m;
              memberName = m.name;
              finalShare =
                typeof nextShareRaw === 'number' && nextShareRaw >= 0
                  ? Math.round(nextShareRaw)
                  : m.share;
              finalPaid = Math.max(0, Math.min(finalShare, Math.round(nextPaidRaw)));
              const isFull = finalPaid >= finalShare && finalShare > 0;
              return {
                ...m,
                share: finalShare,
                paidAmount: finalPaid,
                paid: isFull,
                paidAt: finalPaid > 0 ? formatTimeStampNow().replace('Disimpan ', '') : undefined
              };
            })
          };
        })
      }));

      if (memberName) {
        const rem = Math.max(0, finalShare - finalPaid);
        toast.success(
          rem === 0
            ? `${memberName} lunas (${formatRp(finalPaid)})`
            : finalPaid > 0
              ? `${memberName} mencicil ${formatRp(finalPaid)}`
              : `Pembayaran ${memberName} direset`,
          rem > 0 && finalPaid > 0 ? { description: `Sisa tagihan ${formatRp(rem)}` } : undefined
        );
      }
    },
    []
  );

  const deletePatungan = useCallback(
    (id: string) => {
      const removed = state.patungan.find((p) => p.id === id);
      if (!removed) return;
      setState((prev) => ({
        ...prev,
        patungan: prev.patungan.filter((p) => p.id !== id)
      }));
      toast('Patungan dihapus', {
        description: removed.title,
        action: {
          label: 'Urungkan',
          onClick: () => {
            setState((prev) => ({ ...prev, patungan: [removed, ...prev.patungan] }));
          }
        }
      });
    },
    [state.patungan]
  );

  // PROFILE, COURSES & NOTIFICATIONS
  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch }
    }));
  }, []);

  const updateNotifPrefs = useCallback((patch: Partial<NotifPrefs>) => {
    setState((prev) => ({
      ...prev,
      notifPrefs: { ...prev.notifPrefs, ...patch }
    }));
  }, []);

  const addCourse = useCallback((course: Omit<Course, 'id'>) => {
    const id = `c_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      courses: [...prev.courses, { ...course, id }]
    }));
    toast.success('Mata kuliah ditambahkan', { description: course.name });
  }, []);

  const updateCourse = useCallback((courseId: string, patch: Partial<Omit<Course, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => (c.id === courseId ? { ...c, ...patch } : c))
    }));
    toast.success('Mata kuliah diperbarui');
  }, []);

  const deleteCourse = useCallback(
    (courseId: string) => {
      if (state.courses.length <= 1) {
        toast.error('Minimal harus ada 1 mata kuliah.');
        return;
      }
      setState((prev) => ({
        ...prev,
        courses: prev.courses.filter((c) => c.id !== courseId)
      }));
      toast('Mata kuliah dihapus');
    },
    [state.courses.length]
  );

  const resetToSeed = useCallback(() => {
    const seed = createSeedState();
    setState((prev) => ({
      ...seed,
      profile: prev.profile.isLoggedIn
        ? {
            ...seed.profile,
            name: prev.profile.name,
            email: prev.profile.email,
            major: prev.profile.major,
            dicebear: prev.profile.dicebear,
            isLoggedIn: true
          }
        : {
            ...seed.profile,
            isLoggedIn: false
          }
    }));
    toast.success('Data dikembalikan ke contoh Semester 1', { id: 'kala-reset-seed' });
  }, []);

  const clearToEmptyWorkspace = useCallback((profileOverrides?: Partial<UserProfile>) => {
    setState((prev) => {
      const next = createEmptyWorkspaceState({
        name: profileOverrides?.name ?? prev.profile.name,
        email: profileOverrides?.email ?? prev.profile.email,
        major: profileOverrides?.major ?? prev.profile.major,
        dicebear: profileOverrides?.dicebear ?? prev.profile.dicebear,
        isLoggedIn: profileOverrides?.isLoggedIn ?? prev.profile.isLoggedIn
      });
      return next;
    });
  }, []);

  const resetToEphemeralDemo = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    const seed = createSeedState();
    setState({
      ...seed,
      profile: {
        ...seed.profile,
        isLoggedIn: false
      }
    });
  }, []);

  const importWorkspaceJson = useCallback((rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as WorkspaceState;
      if (
        parsed &&
        Array.isArray(parsed.tasks) &&
        Array.isArray(parsed.notes) &&
        Array.isArray(parsed.patungan) &&
        Array.isArray(parsed.courses)
      ) {
        setState(parsed);
        toast.success('Cadangan data berhasil dipulihkan');
        return true;
      }
    } catch {
      // invalid json
    }
    toast.error('Format file JSON tidak valid');
    return false;
  }, []);

  const replaceWorkspaceState = useCallback((nextState: WorkspaceState) => {
    setState(nextState);
  }, []);

  return {
    state,
    todayIso,
    metrics,
    getCourse,
    addTask,
    updateTask,
    toggleTaskDone,
    toggleTaskPin,
    moveTaskStatus,
    deleteTask,
    createNote,
    updateNoteMeta,
    updateNoteBlocks,
    addNoteBlock,
    deleteNote,
    toggleNotePin,
    addClassSession,
    deleteClassSession,
    addPatungan,
    updatePatungan,
    toggleMemberPaid,
    updateMemberPayment,
    deletePatungan,
    updateProfile,
    updateNotifPrefs,
    addCourse,
    updateCourse,
    deleteCourse,
    resetToSeed,
    clearToEmptyWorkspace,
    resetToEphemeralDemo,
    importWorkspaceJson,
    replaceWorkspaceState
  };
}
