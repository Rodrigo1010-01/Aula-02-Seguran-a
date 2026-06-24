const charGroups = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/"
};

const elements = {
  password: document.querySelector("#password"),
  copyButton: document.querySelector("#copyPassword"),
  copyStatus: document.querySelector("#copyStatus"),
  lengthSlider: document.querySelector("#passwordLength"),
  lengthValue: document.querySelector("#lengthValue"),
  generateButton: document.querySelector("#generatePassword"),
  validationMessage: document.querySelector("#validationMessage"),
  strengthCard: document.querySelector(".strength-card"),
  strengthText: document.querySelector("#strengthText"),
  combinationText: document.querySelector("#combinationText"),
  checkboxes: [...document.querySelectorAll('.option-card input[type="checkbox"]')]
};

function hasSecureRandom() {
  return Boolean(window.crypto && typeof window.crypto.getRandomValues === "function");
}

function secureIndex(max) {
  if (!Number.isInteger(max) || max <= 0) {
    throw new Error("Limite invalido para geracao segura.");
  }

  const randomBuffer = new Uint32Array(1);
  const maxUint32 = 0x100000000;
  const rejectionLimit = maxUint32 - (maxUint32 % max);

  do {
    window.crypto.getRandomValues(randomBuffer);
  } while (randomBuffer[0] >= rejectionLimit);

  return randomBuffer[0] % max;
}

function pickCharacter(characters) {
  return characters[secureIndex(characters.length)];
}

function shuffleSecure(items) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = secureIndex(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

function getSelectedGroups() {
  return elements.checkboxes
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => charGroups[checkbox.id]);
}

function calculatePoolSize(groups) {
  return groups.reduce((total, group) => total + group.length, 0);
}

function estimateEntropy(length, poolSize) {
  if (poolSize <= 0) {
    return 0;
  }

  return length * Math.log2(poolSize);
}

function formatCombinations(length, poolSize) {
  if (poolSize <= 0) {
    return "Selecione ao menos um conjunto de caracteres.";
  }

  const log10Combinations = length * Math.log10(poolSize);
  const exponent = Math.floor(log10Combinations);
  const mantissa = Math.pow(10, log10Combinations - exponent);

  if (exponent < 6) {
    return `${Math.round(Math.pow(poolSize, length)).toLocaleString("pt-BR")} combinações possíveis.`;
  }

  return `Aproximadamente ${mantissa.toFixed(2).replace(".", ",")} x 10^${exponent} combinações possíveis.`;
}

function getStrength(length, poolSize) {
  const entropy = estimateEntropy(length, poolSize);

  if (entropy < 40) {
    return { label: "Fraca", level: "weak" };
  }

  if (entropy < 65) {
    return { label: "Média", level: "medium" };
  }

  if (entropy < 100) {
    return { label: "Forte", level: "strong" };
  }

  return { label: "Muito Forte", level: "very-strong" };
}

function updateStrength() {
  const length = Number(elements.lengthSlider.value);
  const groups = getSelectedGroups();
  const poolSize = calculatePoolSize(groups);
  const strength = getStrength(length, poolSize);

  elements.lengthValue.value = String(length);
  elements.lengthValue.textContent = String(length);
  elements.strengthText.textContent = strength.label;
  elements.strengthCard.dataset.level = strength.level;
  elements.combinationText.textContent = formatCombinations(length, poolSize);
}

function showValidation(message) {
  elements.validationMessage.textContent = message;
}

function generatePassword() {
  elements.copyStatus.textContent = "";

  if (!hasSecureRandom()) {
    showValidation("Seu navegador não oferece a Web Crypto API necessária para gerar senhas com segurança.");
    elements.password.value = "";
    return;
  }

  const selectedGroups = getSelectedGroups();

  if (selectedGroups.length === 0) {
    showValidation("Selecione ao menos uma opção de caractere.");
    elements.password.value = "";
    updateStrength();
    return;
  }

  const length = Number(elements.lengthSlider.value);
  const requiredCharacters = selectedGroups.map(pickCharacter);
  const allCharacters = selectedGroups.join("");

  while (requiredCharacters.length < length) {
    requiredCharacters.push(pickCharacter(allCharacters));
  }

  elements.password.value = shuffleSecure(requiredCharacters).join("");
  showValidation("");
  updateStrength();
}

async function copyPassword() {
  elements.copyStatus.textContent = "";

  if (!elements.password.value) {
    showValidation("Gere uma senha antes de copiar.");
    return;
  }

  try {
    await navigator.clipboard.writeText(elements.password.value);
    elements.copyStatus.textContent = "Senha copiada para a área de transferência.";
  } catch {
    elements.password.focus();
    elements.password.select();
    const copied = document.execCommand("copy");

    if (copied) {
      elements.copyStatus.textContent = "Senha copiada.";
    } else {
      elements.copyStatus.textContent = "Senha selecionada. Pressione Ctrl+C para copiar.";
    }
  }
}

function ensureAtLeastOneOption(event) {
  if (getSelectedGroups().length === 0) {
    event.target.checked = true;
    showValidation("Mantenha ao menos uma opção selecionada.");
    return false;
  } else {
    showValidation("");
    return true;
  }
}

elements.lengthSlider.addEventListener("input", () => {
  updateStrength();
  generatePassword();
});

elements.generateButton.addEventListener("click", generatePassword);
elements.copyButton.addEventListener("click", copyPassword);

elements.checkboxes.forEach((checkbox) => {
  checkbox.addEventListener("change", (event) => {
    const isValidSelection = ensureAtLeastOneOption(event);
    updateStrength();

    if (isValidSelection) {
      generatePassword();
    }
  });
});

if (!hasSecureRandom()) {
  elements.generateButton.disabled = true;
  elements.copyButton.disabled = true;
  showValidation("Este navegador não suporta geração criptograficamente segura.");
} else {
  updateStrength();
  generatePassword();
}
