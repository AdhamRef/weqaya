package com.weqaya.protect.ui.login

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.PasswordField
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink600

/** The website's guided help form: a person answers, since there's no reset yet. */
const val HELP_URL = "https://weekaya.com/help"

@Composable
fun LoginScreen(
    onSignedIn: () -> Unit,
    onCreateAccount: () -> Unit,
    viewModel: LoginViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val keyboard = LocalSoftwareKeyboardController.current
    val context = LocalContext.current

    LaunchedEffect(state.signedIn) {
        if (state.signedIn) onSignedIn()
    }

    LoginContent(
        state = state,
        onCountry = viewModel::onCountryChange,
        onNational = viewModel::onNationalChange,
        onPassword = viewModel::onPasswordChange,
        onTogglePassword = viewModel::togglePasswordVisibility,
        onSubmit = {
            keyboard?.hide()
            viewModel.submit()
        },
        onCreateAccount = onCreateAccount,
        onForgot = {
            runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(HELP_URL))) }
        },
    )
}

@Composable
fun LoginContent(
    state: LoginUiState,
    onCountry: (Country) -> Unit = {},
    onNational: (String) -> Unit = {},
    onPassword: (String) -> Unit = {},
    onTogglePassword: () -> Unit = {},
    onSubmit: () -> Unit = {},
    onCreateAccount: () -> Unit = {},
    onForgot: () -> Unit = {},
) {
    Column(
        Modifier
            .fillMaxSize()
            .background(Canvas)
            .statusBarsPadding()
            .navigationBarsPadding()
            // Without this the keyboard covers the submit button on short screens
            // — and these are budget phones with short screens.
            .imePadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp)
            .padding(top = 36.dp, bottom = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Mascot(Mood.Happy, Modifier.height(104.dp))
        Spacer(Modifier.height(18.dp))
        Text(
            stringResource(R.string.login_title),
            style = MaterialTheme.typography.headlineLarge,
            color = Brand800,
            textAlign = TextAlign.Center,
            modifier = Modifier.semantics { heading() },
        )
        Text(
            stringResource(R.string.login_subtitle),
            style = MaterialTheme.typography.bodyLarge,
            color = Ink600,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(24.dp))

        WeqayaCard {
            PhoneField(
                country = state.country,
                national = state.national,
                onCountryChange = onCountry,
                onNationalChange = onNational,
                enabled = !state.loading,
                isError = state.errorRes != null,
                imeAction = ImeAction.Next,
            )
            Spacer(Modifier.height(14.dp))
            PasswordField(
                value = state.password,
                onValueChange = onPassword,
                visible = state.showPassword,
                onToggleVisible = onTogglePassword,
                enabled = !state.loading,
                isError = state.errorRes != null,
                onDone = onSubmit,
            )
            state.errorRes?.let { res ->
                Spacer(Modifier.height(14.dp))
                Notice(stringResource(res), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
            }
            Spacer(Modifier.height(20.dp))
            GradientButton(
                text = stringResource(R.string.login_submit),
                onClick = onSubmit,
                enabled = state.canSubmit,
                loading = state.loading,
            )
            Spacer(Modifier.height(6.dp))
            QuietButton(stringResource(R.string.login_forgot), onForgot, Modifier.fillMaxWidth(), color = Ink600)
        }

        Spacer(Modifier.height(20.dp))
        // The way out for someone who tapped the wrong answer on the welcome.
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
            Text(stringResource(R.string.login_no_account), style = MaterialTheme.typography.bodyLarge, color = Ink600)
            QuietButton(stringResource(R.string.login_create_account), onCreateAccount, enabled = !state.loading)
        }
    }
}
