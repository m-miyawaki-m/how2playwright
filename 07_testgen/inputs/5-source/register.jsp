<%-- register.jsp（抜粋）: 画面の HTML の元。name 属性（= locator に使える）と表示文言が分かる --%>
<%@ taglib uri="/tags/struts-html" prefix="html" %>
<%@ taglib uri="/tags/struts-bean" prefix="bean" %>
<html:errors/>
<html:form action="/register" method="post">
  <table class="form" border="1">
    <tr><th><bean:message key="label.empNo"/><span class="req">*</span></th>
        <td><html:text property="empNo" styleClass="txt-01" size="8"/></td></tr>
    <tr><th><bean:message key="label.empName"/><span class="req">*</span></th>
        <td><html:text property="empName" styleClass="txt-02" size="30"/></td></tr>
    <%-- …（中略）… --%>
    <tr><th><bean:message key="label.empType"/><span class="req">*</span></th>
        <td><html:radio property="empType" value="1"/>正社員
            <html:radio property="empType" value="2"/>契約社員
            <html:radio property="empType" value="3"/>派遣</td></tr>
    <tr><th><bean:message key="label.contractEnd"/></th>
        <td><html:text property="contractEnd" styleClass="txt-01" size="12"/></td></tr>
  </table>
  <html:submit property="method" value="確認"/>
  <html:reset value="クリア"/>
</html:form>
