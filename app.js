import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const config = window.ACCOUNT_DELETION_CONFIG ?? {};

const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const form = document.querySelector("#deletion-form");
const submitButton = document.querySelector("#submit-button");
const togglePasswordButton = document.querySelector("#toggle-password");
const statusMessage = document.querySelector("#status-message");

const supabaseUrl = config.supabaseUrl ?? "";
const supabaseAnonKey = config.supabaseAnonKey ?? "";

let supabase = null;

if (supabaseUrl && supabaseAnonKey) {
  supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
} else {
  renderStatus(
    "إعدادات Supabase غير مكتملة. حدّث ملف config.js قبل نشر الصفحة.",
    "error",
  );
  submitButton.disabled = true;
}

togglePasswordButton?.addEventListener("click", () => {
  const nextType = passwordInput.type === "password" ? "text" : "password";
  passwordInput.type = nextType;
  togglePasswordButton.textContent = nextType === "password" ? "إظهار" : "إخفاء";
});

form?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabase) {
    return;
  }

  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;

  if (!email || !password) {
    renderStatus("يرجى إدخال البريد الإلكتروني وكلمة السر.", "error");
    return;
  }

  setLoading(true);
  renderStatus("جاري التحقق من الحساب وإرسال الطلب...", "");

  try {
    const { data: signInData, error: signInError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (signInError) {
      throw new Error("تعذر تسجيل الدخول. تأكد من البريد الإلكتروني وكلمة السر.");
    }

    const signedInEmail = signInData.user?.email?.trim().toLowerCase();
    if (signedInEmail && signedInEmail !== email) {
      throw new Error("البريد الإلكتروني المدخل لا يطابق الحساب الذي تم التحقق منه.");
    }

    const { error: requestError } = await supabase.rpc("request_account_deletion");

    if (requestError) {
      throw new Error("تعذر تسجيل طلب حذف الحساب حالياً. حاول مرة أخرى.");
    }

    await supabase.auth.signOut();
    form.reset();
    passwordInput.type = "password";
    togglePasswordButton.textContent = "إظهار";
    renderStatus(
      "تم استلام طلب حذف الحساب بنجاح. سيُحذف الحساب نهائياً بعد 90 يوماً ما لم يتم إلغاء الطلب من التطبيق قبل ذلك.",
      "success",
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "حدث خطأ غير متوقع. حاول مرة أخرى.";
    renderStatus(message, "error");
  } finally {
    setLoading(false);
  }
});

function setLoading(isLoading) {
  submitButton.disabled = isLoading;
  togglePasswordButton.disabled = isLoading;
  submitButton.textContent = isLoading
    ? "جاري إرسال الطلب..."
    : "إرسال طلب حذف الحساب";
}

function renderStatus(message, variant) {
  statusMessage.textContent = message;
  statusMessage.className = "status-message";
  if (variant) {
    statusMessage.classList.add(variant);
  }
}
