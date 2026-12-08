import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/login';

type Props = {
    status?: string;
    canResetPassword?: boolean;
};

export default function Login({ status }: Props) {
    return (
        <>
            <Head title="Masuk" />

            <div className="login-page">
                <div className="login-card">
                    <div className="login-brand">
                        <img
                            src="/img/bb-sultra-sekunder.png"
                            alt="Balai Bahasa Provinsi Sulawesi Tenggara"
                            className="login-logo"
                            width={2002}
                            height={382}
                        />

                    </div>

                    {status && <div className="login-status">{status}</div>}

                    <Form
                        {...store.form()}
                        resetOnSuccess={['password']}
                        className="login-form"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="login-field">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        name="email"
                                        required
                                        autoFocus
                                        tabIndex={1}
                                        autoComplete="email"
                                        placeholder="email@example.com"
                                    />
                                    <InputError message={errors.email} />
                                </div>

                                <div className="login-field">
                                    <Label htmlFor="password">Password</Label>
                                    <PasswordInput
                                        id="password"
                                        name="password"
                                        required
                                        tabIndex={2}
                                        autoComplete="current-password"
                                        placeholder="Password"
                                    />
                                    <InputError message={errors.password} />
                                </div>

                                <div className="login-remember">
                                    <Checkbox
                                        id="remember"
                                        name="remember"
                                        tabIndex={3}
                                    />
                                    <Label htmlFor="remember">
                                        Ingat saya
                                    </Label>
                                </div>

                                <button
                                    type="submit"
                                    className="login-submit"
                                    tabIndex={4}
                                    disabled={processing}
                                    data-test="login-button"
                                >
                                    {processing && <Spinner />}
                                    Masuk
                                </button>
                            </>
                        )}
                    </Form>
                </div>
            </div>
        </>
    );
}
