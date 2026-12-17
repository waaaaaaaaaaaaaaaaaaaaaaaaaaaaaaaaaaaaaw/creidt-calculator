import Card from "../../components/Card/Card.jsx";

import "./styles.css";

import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import Button from "../../components/Button/Button.jsx";
import Label from "../../components/Label/Label.jsx";
import { sendAuth } from "../../utils/api/api.js";
import { checkToken } from "../../utils/api/me.js";

const ErrorCodeText = (error) => {
  switch (error.statusCode) {
    case 401:
      return "Неверный логин или пароль";
    default:
      return error.message;
  }
};

const LoginPage = () => {
  const [loginState, setLoginState] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const from = useLocation().state?.from ?? "/";
  const [valid, setValid] = useState(undefined);

  useEffect(() => {
    checkToken()
      .then((valid) => {
        setValid(true);

        if (valid) {
          navigate("/");
        }
      })
      .catch(() => setValid(true));
  }, [navigate]);

  const onAuth = async () => {
    const required = "Поле не должно быть пустым";
    const errors = {};

    if (!loginState.trim()) {
      errors.login = required;
    }

    if (!password.trim()) {
      errors.password = required;
    }

    setErrors(errors);

    if (Object.keys(errors).length) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { token } = await sendAuth(loginState, password);
      localStorage.setItem("token", token);
      navigate(from, { replace: true });
    } catch (error) {
      setError(ErrorCodeText(error));
    } finally {
      setLoading(false);
    }
  };

  if (valid === undefined) {
    return null;
  }

  return (
    <div className="login-page">
      <Card className="login-card">
        <div className="login-badge">
          <span className="login-badge-dot" />
          <span>Кредитный калькулятор</span>
        </div>

        <div className="caption">Авторизация</div>
        <p className="login-subtitle">Введите логин и пароль для входа в систему</p>

        <div className="login-field">
          <Label htmlFor="login" text="Логин" errorText={errors.login} />
          <input
            id="login"
            className={`login-input ${errors.login ? "is-invalid" : ""}`}
            value={loginState}
            onChange={(e) => setLoginState(e.target.value)}
            placeholder="Например, user1"
            autoComplete="username"
          />
        </div>

        <div className="login-field">
          <Label htmlFor="password" text="Пароль" errorText={errors.password} />
          <input
            id="password"
            className={`login-input ${errors.password ? "is-invalid" : ""}`}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Введите пароль"
            autoComplete="current-password"
          />
        </div>

        <Button className="login-submit" onClick={onAuth} disabled={loading}>
          {loading ? "Входим..." : "Войти"}
        </Button>

        {error && <p className="error-message">{error}</p>}
      </Card>
    </div>
  );
};

export default LoginPage;
