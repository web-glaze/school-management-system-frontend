"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ArrowLeft, CalendarDays, Calendar as CalendarIcon, ChevronRight, Inbox, Loader2, Pencil, Plus, Search, Trash2, MoreVertical } from "lucide-react";
import { useAcademicStore } from "@/store/academicStore";
import { academicService } from "@/services/academic.service";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { usePermission, useHasPermission } from "@/hooks/usePermission";
import { useEffect, useState } from "react";
import { Field, FieldGroup } from "@/components/ui/field";
import { toast } from "sonner";
import { AxiosError } from "axios";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ProfilePanel from "@/components/profile/profilePanel";

type ApiErrorResponse = {
  message?: string;
  errors?: Record<string, string>;
};

interface Teacher {
  id: string;
  teacherCode: string;
  name: string;
  email: string;
  phone: string;
  designation: string;
  joiningDate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function TeachersPage() {
  const { teachers, loading, fetchTeachers, createTeacher, updateTeacher, deleteTeacher } = useAcademicStore();
  const [name, setName] = useState("");
  const [editName, setEditName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [designation, setDesignation] = useState("");
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [pendingTeacher, setPendingTeacher] = useState<{
    name: string;
    email: string;
    phone: string;
    designation: string;
    joiningDate: string;
    isActive: boolean;
  } | null>(null);
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editDesignation, setEditDesignation] = useState("");
  const [editJoiningDate, setEditJoiningDate] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [editIsActive, setEditIsActive] = useState(false);
  const [addTeacherOpen, setAddTeacherOpen] = useState(false);
  const [editTeacherOpen, setEditTeacherOpen] = useState(false);
  const [deleteTeacherOpen, setDeleteTeacherOpen] = useState(false);
  const [joiningDateOpen, setJoiningDateOpen] = useState(false);
  const [editJoiningDateOpen, setEditJoiningDateOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [deletingTeacher, setDeletingTeacher] = useState<Teacher | null>(null);
  const [search, setSearch] = useState("");

  // Prefill from the global search link (?q=...). Runs after the URL has updated.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
  }, []);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [generatingUsername, setGeneratingUsername] = useState(false);
  const [activeTab, setActiveTab] = useState<"teachers" | "personal">("teachers");
  const [profileTeacher, setProfileTeacher] = useState<Teacher | null>(null);
  const [profileDirty, setProfileDirty] = useState(false);
  const [leaveAction, setLeaveAction] = useState<(() => void) | null>(null);
  const requestLeave = (action: () => void) => {
    if (profileDirty) {
      setLeaveAction(() => action);
      return;
    }

    action();
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();

    setFormErrors({});

    const errors: Record<string, string> = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[6-9]\d{9}$/;

    if (!name.trim()) errors.name = "Teacher name is required";

    if (!email.trim()) errors.email = "Email is required";
    else if (!emailRegex.test(email.trim())) errors.email = "Invalid email address";

    if (!phone.trim()) errors.phone = "Phone number is required";
    else if (!phoneRegex.test(phone.trim())) errors.phone = "Phone number must be a valid 10-digit mobile number";

    if (!designation.trim()) errors.designation = "Designation is required";
    if (!joiningDate) errors.joiningDate = "Joining date is required";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      setGeneratingUsername(true);

      const response = await academicService.teachers.generateUsername(name.trim(), email.trim(), phone.trim());

      setPendingTeacher({
        name,
        email,
        phone,
        designation,
        joiningDate,
        isActive,
      });

      setUserName(response.data.data ?? "");

      setPassword("");
      setConfirmPassword("");

      setAddTeacherOpen(false);
      setProfileDialogOpen(true);
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;

      const errors = apiError.response?.data?.errors;

      if (errors) {
        setFormErrors(errors);
        return;
      }

      toast.error(apiError.response?.data?.message ?? "Validation failed");
    } finally {
      setGeneratingUsername(false);
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!pendingTeacher) return;

    if (!userName.trim()) {
      toast.error("Username is required");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      await createTeacher({
        ...pendingTeacher,
        userName,
        password,
      });

      setProfileDialogOpen(false);
      setAddTeacherOpen(false);

      setPendingTeacher(null);

      setName("");
      setEmail("");
      setPhone("");
      setDesignation("");
      setJoiningDate("");
      setIsActive(false);

      setUserName("");
      setPassword("");
      setConfirmPassword("");

      setFormErrors({});

      toast.success("Teacher created successfully");
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;

      const errors = apiError.response?.data?.errors;

      if (errors) {
        setFormErrors(errors);
        return;
      }

      toast.error(apiError.response?.data?.message ?? "Failed to create teacher");
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingTeacher) return;

    try {
      if (editingTeacher.isActive !== editIsActive) {
        await academicService.teachers.updateStatus(editingTeacher.id, editIsActive);
      }

      await updateTeacher(editingTeacher.id, {
        name: editName,
        email: editEmail,
        phone: editPhone,
        designation: editDesignation,
        joiningDate: editJoiningDate,
        isActive: editIsActive,
      });
      setEditTeacherOpen(false);
      setEditingTeacher(null);
      setEditErrors({});

      toast.success("Teacher data updated successfully");
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;

      const errors = apiError.response?.data?.errors;

      if (errors) {
        setEditErrors(errors);
        return;
      }

      toast.error(apiError.response?.data?.message ?? "Failed to update teacher data");
    }
  };

  const handleDelete = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (!deletingTeacher) return;

    try {
      setDeletingId(deletingTeacher.id);

      await deleteTeacher(deletingTeacher.id);

      setDeleteTeacherOpen(false);
      setDeletingTeacher(null);

      toast.success("Teacher deactivated successfully");
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;

      const errors = apiError.response?.data?.errors;

      if (errors) {
        toast.error(Object.values(errors)[0]);
        return;
      }

      toast.error(apiError.response?.data?.message ?? "Failed to deactivate teacher");
    } finally {
      setDeletingId(null);
    }
  };

  const openEditDialog = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setEditName(teacher.name);
    setEditIsActive(teacher.isActive);
    setEditErrors({});
    setEditTeacherOpen(true);
    setEditEmail(teacher.email);
    setEditPhone(teacher.phone);
    setEditDesignation(teacher.designation);
    setEditJoiningDate(teacher.joiningDate.split("T")[0]);
  };

  const openDeleteDialog = (teacher: Teacher) => {
    setDeletingTeacher(teacher);
    setDeleteTeacherOpen(true);
  };

  const authorized = usePermission("teacher.read");
  const canCreate = useHasPermission("teacher.create");
  const canUpdate = useHasPermission("teacher.update");
  const canDelete = useHasPermission("teacher.delete");

  if (authorized === null) {
    return null;
  }

  const clearFormError = (field: string) => {
    setFormErrors((prev) => ({
      ...prev,
      [field]: "",
    }));
  };

  const clearEditError = (field: string) => {
    setEditErrors((prev) => ({
      ...prev,
      [field]: "",
    }));
  };

  const isTeacherChanged =
    editingTeacher &&
    (editName.trim() !== editingTeacher.name ||
      editIsActive !== editingTeacher.isActive ||
      editEmail !== editingTeacher.email ||
      editPhone !== editingTeacher.phone ||
      editDesignation !== editingTeacher.designation ||
      editJoiningDate !== editingTeacher.joiningDate.split("T")[0]);

  const filteredTeachers = teachers.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()) || item.teacherCode.toLowerCase().includes(search.toLowerCase()));

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex md:flex-row flex-col md:items-center items-start justify-between gap-4 mb-10">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Teachers</h1>
            <p className="text-muted-foreground">Manage teachers data</p>
          </div>

          <Dialog
            open={addTeacherOpen}
            onOpenChange={(open) => {
              setAddTeacherOpen(open);
              if (!open) {
                setName("");
                setEmail("");
                setPhone("");
                setDesignation("");
                setJoiningDate("");
                setIsActive(false);
                setUserName("");
                setPassword("");
                setConfirmPassword("");
                setFormErrors({});
              }
            }}
          >
            {canCreate && (<DialogTrigger asChild>
              <Button className="gap-2 px-5">
                <Plus className="size-4" />
                Add Teacher
              </Button>
            </DialogTrigger>)}

            <DialogContent className="sm:max-w-115 p-0 overflow-hidden">
              <div className="border-b px-6 py-5">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <CalendarDays className="size-5 text-primary" />
                  </div>

                  <div>
                    <DialogTitle className="text-lg">Create Teacher</DialogTitle>

                    <DialogDescription>Add a new Teacher</DialogDescription>
                  </div>
                </div>
              </div>

              <form onSubmit={handleCreate} className="space-y-6 p-6">
                <FieldGroup>
                  <Field>
                    <Label>Teacher Name</Label>
                    <Input
                      value={name}
                      onChange={(e) => {
                        const value = e.target.value;

                        setName(value);

                        clearFormError("name");
                      }}
                      className=""
                    />
                    {formErrors.name && <p className="text-sm text-red-500 mt-1">{formErrors.name}</p>}
                  </Field>

                  <Field>
                    <Label>Email</Label>
                    <Input
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFormError("email");
                      }}
                      className=""
                    />
                    {formErrors.email && <p className="text-sm text-red-500 mt-1">{formErrors.email}</p>}
                  </Field>

                  <Field>
                    <Label>Phone</Label>
                    <Input
                      value={phone}
                      inputMode="numeric"
                      maxLength={10}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, "").slice(0, 10);
                        setPhone(value);
                        clearFormError("phone");
                      }}
                      className=""
                    />
                    {formErrors.phone && <p className="text-sm text-red-500 mt-1">{formErrors.phone}</p>}
                  </Field>

                  <Field>
                    <Label>Designation</Label>
                    <Input
                      value={designation}
                      onChange={(e) => {
                        setDesignation(e.target.value);
                        clearFormError("designation");
                      }}
                      className=""
                    />
                    {formErrors.designation && <p className="text-sm text-red-500 mt-1">{formErrors.designation}</p>}
                  </Field>

                  <Field>
                    <Label>Joining Date</Label>
                    <Popover open={joiningDateOpen} onOpenChange={setJoiningDateOpen}>
                      <PopoverTrigger asChild>
                        <Button type="button" variant="outline" className={cn(" h-10 w-full justify-start text-left font-normal", !joiningDate && "text-muted-foreground", formErrors.joiningDate && "border-red-500")}>
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {joiningDate ? format(new Date(joiningDate), "dd MMM yyyy") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>

                      <PopoverContent className="w-auto p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
                        <Calendar
                          mode="single"
                          selected={joiningDate ? new Date(joiningDate) : undefined}
                          onSelect={(date) => {
                            if (!date) return;

                            setJoiningDate(format(date, "yyyy-MM-dd"));
                            clearFormError("joiningDate");
                            setJoiningDateOpen(false);
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                    {formErrors.joiningDate && <p className="text-sm text-red-500 mt-1">{formErrors.joiningDate}</p>}
                  </Field>

                  <Field>
                    <Label>Status</Label>
                    <div className="mt-3">
                      <Switch
                        checked={isActive}
                        onCheckedChange={(checked) => {
                          setIsActive(checked);
                        }}
                      />
                    </div>
                  </Field>
                </FieldGroup>

                <DialogFooter className="gap-2">
                  <DialogClose asChild>
                    <Button variant="outline" type="button">
                      Cancel
                    </Button>
                  </DialogClose>

                  <Button type="submit" disabled={loading || generatingUsername} className="min-w-32.5 gap-2 px-5">
                    {generatingUsername ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Checking...
                      </>
                    ) : (
                      <>
                        <Plus className="size-4" />
                        Create
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>

            <Dialog
              open={profileDialogOpen}
              onOpenChange={(open) => {
                setProfileDialogOpen(open);

                if (!open) {
                  setAddTeacherOpen(true);
                  setPendingTeacher(null);
                  setUserName("");
                  setPassword("");
                  setConfirmPassword("");
                }
              }}
            >
              <DialogContent className="sm:max-w-md">
                <DialogTitle>Create Teacher Profile</DialogTitle>

                <DialogDescription>Set login credentials for this teacher.</DialogDescription>

                <form onSubmit={handleCreateProfile} className="space-y-5 mt-4">
                  <Field>
                    <Label>Username</Label>

                    <Input value={userName} onChange={(e) => setUserName(e.target.value)} />

                    {formErrors.userName && <p className="text-sm text-red-500 mt-1">{formErrors.userName}</p>}
                  </Field>

                  <Field>
                    <Label>Password</Label>

                    <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </Field>

                  <Field>
                    <Label>Confirm Password</Label>

                    <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                  </Field>

                  <Field>
                    <Label>Role</Label>

                    <Input value="TEACHER" readOnly />
                  </Field>

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setProfileDialogOpen(false);
                      }}
                    >
                      Back
                    </Button>

                    <Button type="submit" disabled={loading} className="gap-2">
                      {loading ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        "Create Teacher"
                      )}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </Dialog>
        </div>

        <Tabs value={activeTab} onValueChange={(value) => requestLeave(() => setActiveTab(value as "teachers" | "personal"))}>
          <TabsList className="rounded-full bg-muted/60 p-1">
            <TabsTrigger value="teachers" className="rounded-full px-5 py-2 text-sm data-[state=active]:shadow-sm">
              Teachers
            </TabsTrigger>
            <TabsTrigger value="personal" className="rounded-full px-5 py-2 text-sm data-[state=active]:shadow-sm">
              Personal Info
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {activeTab === "personal" ? (
          profileTeacher ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4 bg-card rounded-md p-5 border border-border/60">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-foreground truncate">{profileTeacher.name}</h2>
                  <p className="text-sm text-muted-foreground truncate">
                    {profileTeacher.teacherCode} • {profileTeacher.designation}
                  </p>
                </div>

                <Button variant="outline" className="gap-2 shrink-0" onClick={() => requestLeave(() => setProfileTeacher(null))}>
                  <ArrowLeft className="size-4" />
                  Back
                </Button>
              </div>

              <ProfilePanel entity="teacher" mode="edit" personId={profileTeacher.id} onDirtyChange={setProfileDirty} />
            </div>
          ) : (
            <div className="bg-card rounded-md p-5 md:p-6 border border-border/60 space-y-4">
              <div className="relative w-full lg:w-87.5 group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4.5 text-muted-foreground group-focus-within:text-primary transition-colors" />

                <Input type="text" placeholder="Search by teacher name or code" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-11" />
              </div>

              {loading && teachers.length === 0 ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="size-6 animate-spin text-primary" />
                </div>
              ) : filteredTeachers.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center">
                  <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-4 text-muted-foreground/75">
                    <Inbox className="size-6 stroke-[1.5]" />
                  </div>

                  <h3 className="text-lg font-bold text-foreground">{teachers.length === 0 ? "No teachers created yet." : "No teachers found."}</h3>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredTeachers.map((teacher) => (
                    <button
                      key={teacher.id}
                      type="button"
                      onClick={() => setProfileTeacher(teacher)}
                      className="group flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all hover:border-primary/50 hover:bg-muted/40 hover:shadow-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground group-hover:text-primary">{teacher.name}</p>
                        <p className="truncate text-sm text-muted-foreground">
                          {teacher.teacherCode} • {teacher.designation}
                        </p>
                      </div>

                      <ChevronRight className="size-4 shrink-0 text-muted-foreground/50 group-hover:text-primary/60" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        ) : (
        <div className="bg-card rounded-md p-5 md:p-6 border border-border/60 space-y-4">
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
            <div className="relative w-full lg:w-87.5 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4.5 text-muted-foreground group-focus-within:text-primary transition-colors" />

              <Input type="text" placeholder="Search by teacher name or code" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-11" />
            </div>
          </div>

          {loading && teachers.length === 0 ? (
            <div className="space-y-4">
              <div className="flex gap-4 border-b border-border/50 pb-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-6 bg-muted rounded flex-1 animate-pulse" />
                ))}
              </div>

              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="flex gap-4 py-2 border-b border-border/20">
                  <div className="h-8 bg-muted rounded flex-1 animate-pulse" />
                  <div className="h-8 bg-muted rounded flex-1 animate-pulse" />
                  <div className="h-8 bg-muted rounded flex-1 animate-pulse" />
                  <div className="h-8 bg-muted rounded flex-1 animate-pulse" />
                </div>
              ))}
            </div>
          ) : filteredTeachers.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 md:p-16 text-center">
              <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-4 text-muted-foreground/75">
                <Inbox className="size-6 stroke-[1.5]" />
              </div>

              <h3 className="text-lg font-bold text-foreground">{teachers.length === 0 ? "No teachers created yet." : "No teachers found."}</h3>
              <p className="text-muted-foreground mt-1.5 max-w-sm">{teachers.length === 0 ? "Add your first teacher to get started." : `Try adjusting your search or filters.`}</p>
            </div>
          ) : (
            <div className="relative w-full overflow-x-auto">
              <Table>
                <TableHeader className="bg-gray-50 dark:bg-muted/15 border-b border-border/60">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="font-bold text-xs uppercase tracking-wider py-4 pl-6 text-foreground/80 min-w-45">Teacher</TableHead>
                    <TableHead className="hidden md:table-cell font-bold text-xs uppercase tracking-wider py-4 text-foreground/80">Code</TableHead>
                    <TableHead className="hidden md:table-cell font-bold text-xs uppercase tracking-wider py-4 text-foreground/80">Phone</TableHead>
                    <TableHead className="hidden md:table-cell font-bold text-xs uppercase tracking-wider py-4 text-foreground/80">Designation</TableHead>
                    <TableHead className="hidden md:table-cell font-bold text-xs uppercase tracking-wider py-4 text-foreground/80">Joining Date</TableHead>
                    <TableHead className="font-bold text-xs uppercase tracking-wider py-4 text-foreground/80 w-20 sm:w-50">Status</TableHead>
                    <TableHead className="hidden md:table-cell font-bold text-xs uppercase tracking-wider py-4 text-foreground/80 min-w-30">Created At</TableHead>
                    {(canUpdate || canDelete) && (<TableHead className="font-bold text-xs uppercase tracking-wider py-4 pr-4 sm:pr-6 text-foreground/80 text-right w-14 md:w-24 sticky right-0 bg-gray-50 dark:bg-muted/15 shadow-lg md:shadow-none border-l border-border/40 md:border-l-0">
                      <span className="md:block">Actions</span>
                    </TableHead>)}
                  </TableRow>
                </TableHeader>

                <TableBody className="divide-y divide-border/30">
                  {filteredTeachers.map((teacher) => (
                    <TableRow key={teacher.id} className="hover:bg-muted/20 transition-colors">
                      <TableCell className="py-4 align-middle">
                        <div className="space-y-1 min-w-0 max-w-35 sm:max-w-55 md:max-w-45">
                          <p className="font-semibold text-foreground text-base leading-tight truncate hover:text-primary transition-colors" title={teacher.name}>
                            {teacher.name}
                          </p>

                          <p className="text-sm text-foreground/50 truncate md:hidden">{teacher.teacherCode}</p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell py-4">{teacher.teacherCode}</TableCell>
                      <TableCell className="hidden md:table-cell py-4">{teacher.phone}</TableCell>
                      <TableCell className="hidden md:table-cell py-4">{teacher.designation}</TableCell>
                      <TableCell className="py-4 text-xs font-medium text-muted-foreground hidden md:table-cell">
                        <div className="flex items-center gap-1.5">
                          <CalendarIcon className="size-5 text-muted-foreground/80" />

                          <span className="text-sm">
                            {new Date(teacher.joiningDate).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 align-middle">
                        <Badge className={teacher.isActive ? "bg-green-100 text-green-700 hover:bg-green-100" : "bg-muted text-muted-foreground"}>{teacher.isActive ? "Active" : "Inactive"}</Badge>
                      </TableCell>

                      <TableCell className="py-4 text-xs font-medium text-muted-foreground hidden md:table-cell">
                        <div className="flex items-center gap-1.5">
                          <CalendarIcon className="size-5 text-muted-foreground/80" />

                          <span className="text-sm">
                            {new Date(teacher.createdAt).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </TableCell>

                      {(canUpdate || canDelete) && (<TableCell className="py-4 pr-4 sm:pr-6 text-right align-middle w-14 md:w-24 bg-card sticky right-0 shadow-lg md:shadow-none border-l border-border/40 md:border-l-0">
                        <div className="hidden md:flex justify-end gap-1">
                          {canUpdate && (<Button
                            variant="ghost"
                            size="icon"
                            className="size-10 rounded-lg text-muted-foreground hover:bg-blue-300/10 hover:text-blue-700 transition-all"
                            title="Edit section"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => openEditDialog(teacher)}
                          >
                            <Pencil className="size-5" />
                          </Button>)}

                          {canDelete && (<Button
                            variant="ghost"
                            size="icon"
                            className="size-10 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all"
                            title="Delete section"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => openDeleteDialog(teacher)}
                          >
                            <Trash2 className="size-5" />
                          </Button>)}
                        </div>

                        <div className="md:hidden flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-9" onPointerDown={(e) => e.stopPropagation()}>
                                <MoreVertical className="size-5" />
                              </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">
                              {canUpdate && (<DropdownMenuItem onClick={() => openEditDialog(teacher)}>
                                <Pencil className="mr-2 size-4" />
                                Edit
                              </DropdownMenuItem>)}

                              {canDelete && (<DropdownMenuItem onClick={() => openDeleteDialog(teacher)} className="text-destructive">
                                <Trash2 className="mr-2 size-4" />
                                Delete
                              </DropdownMenuItem>)}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>)}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
        )}
      </div>

      <Dialog
        open={editTeacherOpen}
        onOpenChange={(open) => {
          setEditTeacherOpen(open);

          if (!open) {
            setEditingTeacher(null);
            setEditErrors({});
          }
        }}
      >
        <DialogContent className="sm:max-w-115 p-0 overflow-hidden">
          <div className="border-b px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Pencil className="size-5 text-primary" />
              </div>

              <div>
                <DialogTitle className="text-lg">Edit Teacher</DialogTitle>

                <DialogDescription>Update Teacher details</DialogDescription>
              </div>
            </div>
          </div>

          <form onSubmit={handleUpdate} className="space-y-6 p-6">
            <FieldGroup>
              <Field>
                <Label>Teacher Name</Label>
                <Input
                  value={editName}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    clearEditError("name");
                  }}
                  className=""
                />
                {editErrors.name && <p className="text-sm text-red-500 mt-1">{editErrors.name}</p>}
              </Field>

              <Field>
                <Label>Email</Label>
                <Input
                  value={editEmail}
                  onChange={(e) => {
                    setEditEmail(e.target.value);
                    clearEditError("email");
                  }}
                  className=""
                />
                {editErrors.email && <p className="text-sm text-red-500 mt-1">{editErrors.email}</p>}
              </Field>

              <Field>
                <Label>Phone</Label>
                <Input
                  value={editPhone}
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setEditPhone(value);
                    clearEditError("phone");
                  }}
                  className=""
                />
                {editErrors.phone && <p className="text-sm text-red-500 mt-1">{editErrors.phone}</p>}
              </Field>

              <Field>
                <Label>Designation</Label>
                <Input
                  value={editDesignation}
                  onChange={(e) => {
                    setEditDesignation(e.target.value);
                    clearEditError("designation");
                  }}
                  className=""
                />
                {editErrors.designation && <p className="text-sm text-red-500 mt-1">{editErrors.designation}</p>}
              </Field>

              <Field>
                <Label>Joining Date</Label>
                <Popover open={editJoiningDateOpen} onOpenChange={setEditJoiningDateOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" className={cn(" h-10 w-full justify-start text-left font-normal", !editJoiningDate && "text-muted-foreground", editErrors.joiningDate && "border-red-500")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {editJoiningDate ? format(new Date(editJoiningDate), "dd MMM yyyy") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>

                  <PopoverContent className="w-auto p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
                    <Calendar
                      mode="single"
                      selected={editJoiningDate ? new Date(editJoiningDate) : undefined}
                      defaultMonth={editJoiningDate ? new Date(editJoiningDate) : new Date()}
                      onSelect={(date) => {
                        if (!date) return;

                        setEditJoiningDate(format(date, "yyyy-MM-dd"));
                        clearEditError("joiningDate");
                        setEditJoiningDateOpen(false);
                      }}
                    />
                  </PopoverContent>
                </Popover>
                {editErrors.joiningDate && <p className="text-sm text-red-500 mt-1">{editErrors.joiningDate}</p>}
              </Field>

              <Field>
                <Label>Active Teacher</Label>
                <div className="mt-3">
                  <Switch checked={editIsActive} onCheckedChange={setEditIsActive} />
                </div>
              </Field>
            </FieldGroup>

            <DialogFooter className="gap-2">
              <DialogClose asChild>
                <Button variant="outline" type="button">
                  Cancel
                </Button>
              </DialogClose>

              <Button type="submit" disabled={loading || !isTeacherChanged} className="min-w-32.5 gap-2 px-5">
                {loading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Pencil className="size-4" />
                    Update
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTeacherOpen} onOpenChange={setDeleteTeacherOpen}>
        <AlertDialogContent className="sm:max-w-105">
          <AlertDialogHeader>
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-destructive/10">
              <Trash2 className="size-6 text-destructive" />
            </div>

            <AlertDialogTitle className="w-full text-center text-xl">{deletingTeacher?.isActive ? "Deactivate Teacher?" : "Teacher Already Deactivated"}</AlertDialogTitle>

            <AlertDialogDescription className="text-center">
              {deletingTeacher?.isActive ? (
                <>
                  This will deactivate the teacher account. All attendance, timetable, and academic history will be preserved.
                  <span className="font-semibold text-foreground"> {deletingTeacher?.name}</span>.
                </>
              ) : (
                <>
                  <span className="font-semibold text-foreground">{deletingTeacher?.name}</span>
                  {"'s"} profile is already deactivated.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>

            <AlertDialogAction onClick={handleDelete} disabled={!!deletingId || !deletingTeacher?.isActive} className="h-11 w-40 bg-destructive text-white hover:bg-destructive/90">
              {deletingId ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Deleting...
                </>
              ) : !deletingTeacher?.isActive ? (
                "Already Deactivated"
              ) : (
                <>
                  <Trash2 className="mr-2 size-4" />
                  Deactivate Teacher
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Leaving the personal info with unsaved changes */}
      <AlertDialog
        open={!!leaveAction}
        onOpenChange={(open) => {
          if (!open) setLeaveAction(null);
        }}
      >
        <AlertDialogContent className="sm:max-w-105">
          <AlertDialogHeader>
            <AlertDialogTitle className="w-full text-center text-xl">Discard unsaved changes?</AlertDialogTitle>

            <AlertDialogDescription className="text-center">You have changes that are not saved yet. If you leave now, they will be lost.</AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel className="h-11">Keep editing</AlertDialogCancel>

            <AlertDialogAction
              className="h-11"
              onClick={() => {
                const action = leaveAction;
                setLeaveAction(null);
                action?.();
              }}
            >
              Discard changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
