const API_BASE = "https://open.er-api.com/v6/latest/";

const currencyNames = {
    USD: "Доллар США",
    KGS: "Кыргызский сом",
    EUR: "Евро",
    GBP: "Фунт стерлингов",
    RUB: "Российский рубль",
    KZT: "Казахстанский тенге",
    TRY: "Турецкая лира",
    CNY: "Китайский юань",
    JPY: "Японская иена"
};

const form = document.querySelector("#converterForm");
const amountInput = document.querySelector("#fromAmount");
const fromCurrency = document.querySelector("#fromCurrency");
const toCurrency = document.querySelector("#toCurrency");
const toAmount = document.querySelector("#toAmount");
const rateValue = document.querySelector("#rateValue");
const updatedValue = document.querySelector("#updatedValue");
const formMessage = document.querySelector("#formMessage");
const fromName = document.querySelector("#fromName");
const toName = document.querySelector("#toName");
const swapButton = document.querySelector("#swapButton");

let currentRates = null;
let currentBase = "";
let requestNumber = 0;

function formatNumber(value) {
    return new Intl.NumberFormat("ru-RU", {
        maximumFractionDigits: 2
    }).format(value);
}

function updateCurrencyNames() {
    fromName.textContent = currencyNames[fromCurrency.value];
    toName.textContent = currencyNames[toCurrency.value];
}

function showMessage(message, isError = false) {
    formMessage.textContent = message;
    formMessage.classList.toggle("error", isError);
}

function convertAmount() {
    updateCurrencyNames();

    const amount = Number(amountInput.value);
    const rate = currentRates?.[toCurrency.value];

    if (amountInput.value.trim() === "" || !Number.isFinite(amount) || amount <= 0) {
        toAmount.textContent = "—";
        showMessage("Введите сумму больше нуля.", true);
        return;
    }

    if (!rate || currentBase !== fromCurrency.value) {
        toAmount.textContent = "—";
        return;
    }

    toAmount.textContent = formatNumber(amount * rate);
    rateValue.textContent = `1 ${fromCurrency.value} = ${formatNumber(rate)} ${toCurrency.value}`;
    showMessage("Расчёт готов. Можно изменить сумму или валюту.");
}

async function loadRates(baseCurrency) {
    const thisRequest = ++requestNumber;

    currentRates = null;
    currentBase = "";
    toAmount.textContent = "…";
    rateValue.textContent = "Загружаем курс…";
    updatedValue.textContent = "Обновляем данные";
    showMessage("Получаем актуальный курс валют…");

    try {
        const response = await fetch(
            `${API_BASE}${encodeURIComponent(baseCurrency)}`,
            {
                cache: "no-store"
            }
        );

        if (!response.ok) {
            throw new Error("Не удалось получить курс. Попробуйте ещё раз.");
        }

        const data = await response.json();

        if (data.result !== "success" || !data.rates) {
            throw new Error("Сервис временно не вернул данные.");
        }

        if (thisRequest !== requestNumber) {
            return;
        }

        currentRates = data.rates;
        currentBase = baseCurrency;

        const updatedAt = data.time_last_update_utc
            ? new Date(data.time_last_update_utc)
            : new Date();

        updatedValue.textContent = updatedAt.toLocaleString("ru-RU", {
            dateStyle: "medium",
            timeStyle: "short"
        });

        convertAmount();
    } catch (error) {
        if (thisRequest !== requestNumber) {
            return;
        }

        currentRates = null;
        currentBase = "";
        toAmount.textContent = "—";
        rateValue.textContent = "Курс временно недоступен";
        updatedValue.textContent = "Попробуйте обновить страницу.";
        showMessage(error.message, true);
    }
}

form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (currentBase !== fromCurrency.value || !currentRates) {
        loadRates(fromCurrency.value);
        return;
    }

    convertAmount();
});

amountInput.addEventListener("input", convertAmount);

fromCurrency.addEventListener("change", function () {
    loadRates(fromCurrency.value);
});

toCurrency.addEventListener("change", function () {
    convertAmount();
});

swapButton.addEventListener("click", function () {
    const previousFrom = fromCurrency.value;

    fromCurrency.value = toCurrency.value;
    toCurrency.value = previousFrom;

    loadRates(fromCurrency.value);
});

loadRates(fromCurrency.value);
